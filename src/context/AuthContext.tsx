import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  User, 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  signInWithPopup, 
  signInWithRedirect,
  getRedirectResult,
  sendPasswordResetEmail,
  sendEmailVerification,
  updatePassword,
  updateProfile,
  deleteUser,
  signInAnonymously
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, googleProvider, getAuthErrorMessage, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserProfile } from '../types';
import { getClientMetadata, fetchNetworkMetadata, ClientMetadata } from '../lib/clientMetadata';

interface AuthContextType {
  currentUser: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  loginWithEmail: (e: string, p: string) => Promise<void>;
  signupWithEmail: (e: string, p: string, name: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  resetPassword: (e: string) => Promise<void>;
  sendVerificationEmail: () => Promise<void>;
  changePassword: (newPass: string) => Promise<void>;
  logout: () => Promise<void>;
  deleteUserAccount: () => Promise<void>;
  updateProfileSettings: (data: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  /**
   * Synchronizes authenticated user data with Firestore document 'users/{uid}'
   * Creates initial profile with all required metadata if new, or updates login count/metadata if existing.
   */
  const syncUserProfile = async (user: User, providerOverride?: string): Promise<UserProfile> => {
    const userRef = doc(db, 'users', user.uid);
    const now = new Date().toISOString();
    const providerId = providerOverride || user.providerData[0]?.providerId || 'google.com';
    const clientMeta = getClientMetadata();

    // Fetch network metadata non-blocking
    const networkMeta = await fetchNetworkMetadata();
    const fullClientMeta: ClientMetadata = { ...clientMeta, ...networkMeta };

    try {
      let snapshot;
      try {
        snapshot = await getDoc(userRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
      }

      if (snapshot.exists()) {
        const existingData = snapshot.data() as UserProfile;
        const newLoginCount = (existingData.loginCount || 0) + 1;

        const updatedFields: Partial<UserProfile> = {
          lastLogin: now,
          lastActive: now,
          loginCount: newLoginCount,
          lastLoginProvider: providerId,
          updatedAt: now,
          displayName: user.displayName || existingData.displayName || user.email?.split('@')[0] || 'Orvix Creator',
          photoURL: user.photoURL || existingData.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
          provider: providerId || existingData.provider || 'google.com',
          email: user.email || existingData.email,
          emailVerified: user.emailVerified,
          clientMetadata: fullClientMeta,
        };

        try {
          await updateDoc(userRef, updatedFields);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
        }

        const mergedProfile = { ...existingData, ...updatedFields };
        setUserProfile(mergedProfile);
        return mergedProfile;
      } else {
        // Create brand new user document with all required fields
        const username = user.email ? user.email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '') : `user_${user.uid.slice(0, 6)}`;
        
        const newProfile: UserProfile = {
          uid: user.uid,
          displayName: user.displayName || user.email?.split('@')[0] || 'Orvix Creator',
          username,
          email: user.email || '',
          photoURL: user.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
          provider: providerId,
          emailVerified: user.emailVerified,
          createdAt: now,
          updatedAt: now,
          lastLogin: now,
          lastActive: now,
          loginCount: 1,
          lastLoginProvider: providerId,
          role: 'user',
          plan: 'pro',
          status: 'active',
          subscriptionPlan: 'pro',
          onboardingCompleted: true,
          timezone: fullClientMeta.timezone || 'UTC',
          theme: 'dark',
          clientMetadata: fullClientMeta,
          notifications: {
            emailAlerts: true,
            postPublished: true,
            queueEmpty: true,
            weeklyDigest: true,
          },
        };

        try {
          await setDoc(userRef, newProfile);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
        }

        setUserProfile(newProfile);
        return newProfile;
      }
    } catch (err) {
      console.warn('Firestore user profile sync fallback:', err);
      
      const fallbackProfile: UserProfile = {
        uid: user.uid,
        email: user.email || '',
        displayName: user.displayName || user.email?.split('@')[0] || 'Orvix Creator',
        username: user.email ? user.email.split('@')[0] : `user_${user.uid.slice(0, 6)}`,
        photoURL: user.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        provider: providerId,
        emailVerified: user.emailVerified,
        createdAt: now,
        updatedAt: now,
        lastLogin: now,
        lastActive: now,
        loginCount: 1,
        lastLoginProvider: providerId,
        role: 'user',
        plan: 'pro',
        status: 'active',
        subscriptionPlan: 'pro',
        onboardingCompleted: true,
        timezone: fullClientMeta.timezone || 'UTC',
        theme: 'dark',
        clientMetadata: fullClientMeta,
        notifications: {
          emailAlerts: true,
          postPublished: true,
          queueEmpty: true,
          weeklyDigest: true,
        },
      };
      setUserProfile(fallbackProfile);
      return fallbackProfile;
    }
  };

  useEffect(() => {
    getRedirectResult(auth)
      .then(async (result) => {
        if (result && result.user) {
          await syncUserProfile(result.user, 'google.com');
        }
      })
      .catch((err) => {
        if (err && err.code !== 'auth/no-auth-event') {
          console.error('[Firebase Auth] Redirect auth result error:', err);
        }
      });

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);
        await syncUserProfile(user);
        setLoading(false);
      } else {
        try {
          console.log('[Firebase Auth] No user signed in. Initiating anonymous session...');
          await signInAnonymously(auth);
        } catch (anonErr) {
          console.warn('[Firebase Auth] Anonymous sign-in note:', anonErr);
          setCurrentUser(null);
          setUserProfile(null);
          setLoading(false);
        }
      }
    });

    return unsubscribe;
  }, []);

  const loginWithGoogle = async () => {
    setLoading(true);
    try {
      let result;
      try {
        result = await signInWithPopup(auth, googleProvider);
      } catch (popupErr: any) {
        if (popupErr?.code === 'auth/popup-blocked') {
          await signInWithRedirect(auth, googleProvider);
          return;
        }
        throw popupErr;
      }

      if (result && result.user) {
        await syncUserProfile(result.user, 'google.com');
      }
    } catch (err: any) {
      const friendlyMsg = getAuthErrorMessage(err);
      throw new Error(friendlyMsg);
    } finally {
      setLoading(false);
    }
  };

  const loginWithEmail = async (email: string, pass: string) => {
    setLoading(true);
    try {
      const res = await signInWithEmailAndPassword(auth, email, pass);
      await syncUserProfile(res.user, 'password');
    } catch (err: any) {
      const friendlyMsg = getAuthErrorMessage(err);
      throw new Error(friendlyMsg);
    } finally {
      setLoading(false);
    }
  };

  const signupWithEmail = async (email: string, pass: string, name: string) => {
    setLoading(true);
    try {
      const res = await createUserWithEmailAndPassword(auth, email, pass);
      if (res.user) {
        await updateProfile(res.user, { displayName: name });
        try {
          await sendEmailVerification(res.user);
        } catch (vErr) {
          console.warn('Verification email note:', vErr);
        }
      }
      await syncUserProfile(res.user, 'password');
    } catch (err: any) {
      const friendlyMsg = getAuthErrorMessage(err);
      throw new Error(friendlyMsg);
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (err: any) {
      const friendlyMsg = getAuthErrorMessage(err);
      throw new Error(friendlyMsg);
    }
  };

  const sendVerificationEmail = async () => {
    if (!currentUser) throw new Error('No active session.');
    try {
      await sendEmailVerification(currentUser);
    } catch (err: any) {
      const friendlyMsg = getAuthErrorMessage(err);
      throw new Error(friendlyMsg);
    }
  };

  const changePassword = async (newPass: string) => {
    if (!currentUser) throw new Error('No active session.');
    try {
      await updatePassword(currentUser, newPass);
    } catch (err: any) {
      const friendlyMsg = getAuthErrorMessage(err);
      throw new Error(friendlyMsg);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await signOut(auth);
      setCurrentUser(null);
      setUserProfile(null);
    } catch (err: any) {
      const friendlyMsg = getAuthErrorMessage(err);
      throw new Error(friendlyMsg);
    } finally {
      setLoading(false);
    }
  };

  const deleteUserAccount = async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      await deleteUser(currentUser);
      setCurrentUser(null);
      setUserProfile(null);
    } catch (err: any) {
      const friendlyMsg = getAuthErrorMessage(err);
      throw new Error(friendlyMsg);
    } finally {
      setLoading(false);
    }
  };

  const updateProfileSettings = async (data: Partial<UserProfile>) => {
    if (!userProfile || !currentUser) return;
    const now = new Date().toISOString();
    const updated = { ...userProfile, ...data, updatedAt: now };
    setUserProfile(updated);

    try {
      const userRef = doc(db, 'users', currentUser.uid);
      await updateDoc(userRef, { ...data, updatedAt: now });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.uid}`);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        userProfile,
        loading,
        loginWithEmail,
        signupWithEmail,
        loginWithGoogle,
        resetPassword,
        sendVerificationEmail,
        changePassword,
        logout,
        deleteUserAccount,
        updateProfileSettings,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
