import { initializeApp, getApps, getApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { 
  getAuth, 
  GoogleAuthProvider, 
  setPersistence, 
  browserLocalPersistence 
} from "firebase/auth";
import { getFirestore, doc, getDocFromServer } from "firebase/firestore";
import firebaseConfigJson from "../../firebase-applet-config.json";

const firebaseConfig = {
  apiKey: firebaseConfigJson.apiKey,
  authDomain: firebaseConfigJson.authDomain,
  projectId: firebaseConfigJson.projectId,
  storageBucket: firebaseConfigJson.storageBucket,
  messagingSenderId: firebaseConfigJson.messagingSenderId,
  appId: firebaseConfigJson.appId,
  measurementId: firebaseConfigJson.measurementId,
};

// Initialize Firebase App
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Firebase Analytics if supported in environment
export let analytics: any = null;
if (typeof window !== "undefined") {
  isSupported().then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  }).catch(() => {});
}

// Initialize Firebase Auth
export const auth = getAuth(app);

// Enable persistent sessions across browser restarts
setPersistence(auth, browserLocalPersistence).catch((err) => {
  console.warn("Auth persistence initialization note:", err);
});

// Configure Google Auth Provider
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

// Initialize Firestore
const databaseId = (firebaseConfigJson as { firestoreDatabaseId?: string }).firestoreDatabaseId || "(default)";
export const db = getFirestore(app, databaseId);

/**
 * Validates connection to Firestore backend
 */
export async function validateFirestoreConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('offline')) {
      console.warn("Firestore connection check: client offline or config note.");
    }
  }
}
validateFirestoreConnection();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const currentUser = auth.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo: currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Production error message mapper for Firebase Authentication
 */
export function getAuthErrorMessage(error: any): string {
  if (!error) return "An unexpected error occurred. Please try again.";

  const errorCode = error.code || error.message || "";

  switch (errorCode) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Sign in was cancelled by user.";
    
    case "auth/popup-blocked":
      return "Pop-up window was blocked by your browser. Please allow popups for this domain or try again.";

    case "auth/unauthorized-domain": {
      const host = typeof window !== "undefined" ? window.location.hostname : "current domain";
      return `Unauthorized Domain (${host}): This domain is not authorized in your Firebase project. To enable Google Sign-In, go to Firebase Console -> Authentication -> Settings -> Authorized domains, and add "${host}".`;
    }

    case "auth/network-request-failed":
      return "Network connection failed. Please verify your internet connection and try again.";

    case "auth/account-exists-with-different-credential":
      return "An account already exists with the same email address using a different sign-in provider.";

    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Invalid credentials provided. Please double check your email and password.";

    case "auth/user-disabled":
      return "This account has been disabled. Please contact support for assistance.";

    case "auth/operation-not-allowed":
      return "Google Sign-In is not enabled for this project configuration.";

    case "auth/too-many-requests":
      return "Too many unsuccessful attempts. Access disabled temporarily. Please try again later.";

    case "auth/user-token-expired":
    case "auth/id-token-expired":
    case "auth/requires-recent-login":
      return "Your session has expired. Please log in again.";

    case "auth/invalid-email":
      return "Please enter a valid email address.";

    case "auth/email-already-in-use":
      return "An account with this email address already exists. Please sign in instead.";

    case "auth/weak-password":
      return "Password is too weak. Please choose a password with at least 6 characters.";

    default:
      if (typeof errorCode === "string" && errorCode.startsWith("auth/")) {
        return `Authentication error (${errorCode.replace("auth/", "")}). Please try again.`;
      }
      return error.message || "Authentication failed. Please try again.";
  }
}

export default app;
