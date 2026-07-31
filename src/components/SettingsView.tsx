import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { ConfirmationModal } from './ConfirmationModal';
import { 
  User, 
  Bell, 
  Moon, 
  Sun, 
  Shield, 
  Trash2, 
  Save, 
  Globe, 
  Check, 
  AlertTriangle,
  X,
  Lock,
  Mail,
  CheckCircle2,
  RefreshCw,
  Smartphone,
  Key
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const { userProfile, updateProfileSettings, deleteUserAccount, sendVerificationEmail, changePassword } = useAuth();
  const { darkMode, setDarkMode, addNotification } = useApp();

  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [photoURL, setPhotoURL] = useState(userProfile?.photoURL || '');
  const [timezone, setTimezone] = useState(userProfile?.timezone || 'UTC');

  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState('');

  const [verificationLoading, setVerificationLoading] = useState(false);

  const [notifications, setNotificationsState] = useState(
    userProfile?.notifications || {
      emailAlerts: true,
      postPublished: true,
      queueEmpty: true,
      weeklyDigest: true,
    }
  );

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [confirmDeleteText, setConfirmDeleteText] = useState('');

  const handleSaveProfile = async () => {
    await updateProfileSettings({
      displayName,
      photoURL,
      timezone,
      notifications,
    });
    addNotification('success', 'Settings Saved', 'Your profile preferences were updated.');
  };

  const handleSendVerification = async () => {
    setVerificationLoading(true);
    try {
      await sendVerificationEmail();
      addNotification('success', 'Verification Sent', `Check ${userProfile?.email} for your verification link.`);
    } catch (err: any) {
      addNotification('error', 'Verification Failed', err.message || 'Could not send verification email.');
    } finally {
      setVerificationLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg('');

    if (newPassword.length < 8) {
      setPasswordMsg('New password must be at least 8 characters long.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPasswordMsg('New passwords do not match.');
      return;
    }

    setPasswordLoading(true);
    try {
      await changePassword(newPassword);
      addNotification('success', 'Password Updated', 'Your account password has been changed.');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err: any) {
      setPasswordMsg(err.message || 'Could not update password.');
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (confirmDeleteText !== 'DELETE') return;
    await deleteUserAccount();
  };

  return (
    <div className="space-y-6 pb-16 max-w-4xl mx-auto">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Account & Security Settings</h1>
        <p className="text-xs text-slate-400 mt-1">
          Manage your Orvix credentials, email verification, password security, and mobile Expo setup.
        </p>
      </div>

      {/* Section 1: Profile Information */}
      <div className="p-6 rounded-3xl bg-[#141416] border border-white/5 shadow-md space-y-6">
        <div className="flex items-center gap-2 border-b border-white/5 pb-4">
          <User className="w-5 h-5 text-indigo-400" />
          <h2 className="text-base font-bold text-white">Profile & Identity</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1.5">
              Display Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-4 py-2.5 text-xs rounded-full border border-white/10 bg-white/5 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-300">
                Email & Verification Status
              </label>
              {userProfile?.emailVerified ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  <CheckCircle2 className="w-3 h-3" /> Email Verified
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleSendVerification}
                  disabled={verificationLoading}
                  className="text-[10px] font-bold text-indigo-400 hover:underline flex items-center gap-1"
                >
                  {verificationLoading ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Mail className="w-3 h-3" />}
                  Resend Verification Email
                </button>
              )}
            </div>
            <input
              type="email"
              value={userProfile?.email || ''}
              disabled
              className="w-full px-4 py-2.5 text-xs rounded-full border border-white/5 bg-black/40 text-slate-400 cursor-not-allowed"
            />
          </div>

          <div className="md:col-span-2">
            <label className="text-xs font-semibold text-slate-300 block mb-1.5">
              Avatar Photo URL
            </label>
            <input
              type="text"
              value={photoURL}
              onChange={(e) => setPhotoURL(e.target.value)}
              placeholder="https://images.unsplash.com/..."
              className="w-full px-4 py-2.5 text-xs rounded-full border border-white/10 bg-white/5 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* Section 2: Security & Password Update */}
      <div className="p-6 rounded-3xl bg-[#141416] border border-white/5 shadow-md space-y-6">
        <div className="flex items-center gap-2 border-b border-white/5 pb-4">
          <Shield className="w-5 h-5 text-indigo-400" />
          <h2 className="text-base font-bold text-white">Password & Security</h2>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-4">
          {passwordMsg && (
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{passwordMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                New Password (min 8 chars)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-3" />
                <input
                  type="password"
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-11 pr-4 py-2.5 text-xs rounded-full border border-white/10 bg-white/5 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-3" />
                <input
                  type="password"
                  minLength={8}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-11 pr-4 py-2.5 text-xs rounded-full border border-white/10 bg-white/5 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={passwordLoading || !newPassword}
              className="px-5 py-2.5 rounded-full bg-indigo-600 text-white font-bold text-xs hover:bg-indigo-700 disabled:opacity-50 transition-all flex items-center gap-2"
            >
              {passwordLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
              <span>Update Password</span>
            </button>
          </div>
        </form>
      </div>

      {/* Section 3: Mobile Native (Expo / React Native) Credentials Reference */}
      <div className="p-6 rounded-3xl bg-[#141416] border border-white/5 shadow-md space-y-4">
        <div className="flex items-center gap-2 border-b border-white/5 pb-4">
          <Smartphone className="w-5 h-5 text-indigo-400" />
          <h2 className="text-base font-bold text-white">Expo & Mobile App Firebase Configuration Guide</h2>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          If you are building or bundling the standalone <strong>React Native (Expo)</strong> client for iOS and Android, make sure to supply the required native credential files and client IDs in your build environment:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-2">
            <div className="flex items-center gap-2 font-bold text-white">
              <Key className="w-4 h-4 text-indigo-400" /> Android Configuration
            </div>
            <ul className="text-[11px] text-slate-400 space-y-1 list-disc pl-4">
              <li>Place <code className="text-indigo-300">google-services.json</code> in project root.</li>
              <li>Add SHA-1 & SHA-256 certificate fingerprints in Firebase Console.</li>
              <li>Ensure package name matches <code className="text-indigo-300">app.json</code> (<code className="text-indigo-300">com.orvix.app</code>).</li>
            </ul>
          </div>

          <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-2">
            <div className="flex items-center gap-2 font-bold text-white">
              <Key className="w-4 h-4 text-indigo-400" /> iOS Configuration
            </div>
            <ul className="text-[11px] text-slate-400 space-y-1 list-disc pl-4">
              <li>Place <code className="text-indigo-300">GoogleService-Info.plist</code> in project root.</li>
              <li>Add URL Scheme with reversed client ID in <code className="text-indigo-300">app.json</code>.</li>
              <li>Ensure iOS Bundle Identifier matches Firebase app ID.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Section 4: Regional & Theme Preferences */}
      <div className="p-6 rounded-3xl bg-[#141416] border border-white/5 shadow-md space-y-6">
        <div className="flex items-center gap-2 border-b border-white/5 pb-4">
          <Globe className="w-5 h-5 text-indigo-400" />
          <h2 className="text-base font-bold text-white">Regional & Theme Settings</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1.5">
              Schedule Timezone
            </label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full px-4 py-2.5 text-xs rounded-full border border-white/10 bg-white/5 text-white focus:outline-none"
            >
              <option value="UTC" className="bg-[#141416] text-white">UTC (Coordinated Universal Time)</option>
              <option value="America/New_York" className="bg-[#141416] text-white">America/New_York (EST)</option>
              <option value="America/Los_Angeles" className="bg-[#141416] text-white">America/Los_Angeles (PST)</option>
              <option value="Europe/London" className="bg-[#141416] text-white">Europe/London (GMT)</option>
              <option value="Asia/Tokyo" className="bg-[#141416] text-white">Asia/Tokyo (JST)</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1.5">
              Appearance Theme
            </label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setDarkMode(false)}
                className={`flex-1 py-2.5 rounded-full border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                  !darkMode ? 'border-indigo-500 bg-indigo-500/20 text-indigo-300' : 'border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                <Sun className="w-4 h-4 text-amber-400" /> Light Mode
              </button>
              <button
                type="button"
                onClick={() => setDarkMode(true)}
                className={`flex-1 py-2.5 rounded-full border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                  darkMode ? 'border-indigo-500 bg-indigo-500/20 text-indigo-300' : 'border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                <Moon className="w-4 h-4 text-indigo-400" /> Dark Bento Mode
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Save Changes Bar */}
      <div className="flex justify-end pt-2">
        <button
          onClick={handleSaveProfile}
          className="px-6 py-3 rounded-full bg-indigo-600 text-white font-bold text-xs hover:bg-indigo-700 shadow-md transition-all flex items-center gap-2"
        >
          <Save className="w-4 h-4" /> Save Preferences
        </button>
      </div>

      {/* Danger Zone */}
      <div className="p-6 rounded-3xl bg-rose-500/5 border border-rose-500/20 space-y-4">
        <div className="flex items-center gap-2 text-rose-400">
          <AlertTriangle className="w-5 h-5" />
          <h2 className="text-base font-bold">Danger Zone</h2>
        </div>
        <p className="text-xs text-slate-400">
          Permanently delete your Orvix user account, scheduled queue, and saved credentials.
        </p>
        <button
          onClick={() => setShowDeleteModal(true)}
          className="px-5 py-2.5 rounded-full bg-rose-600 text-white font-bold text-xs hover:bg-rose-700 transition-colors shadow-md"
        >
          Delete Account
        </button>
      </div>

      {/* Delete Account Confirmation Modal */}
      <ConfirmationModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete Account Permanently?"
        description="This will permanently delete your user account, scheduled queue, and social credentials. This action cannot be undone."
        confirmText="Delete Account"
        cancelText="Cancel"
        variant="danger"
        requireTextConfirmation="DELETE"
        onConfirm={async () => {
          try {
            await deleteUserAccount();
            addNotification('info', 'Account Deleted', 'Your account has been deleted.');
          } catch (err: any) {
            addNotification('error', 'Delete Failed', 'Unable to delete account. Please try logging in again.');
          }
        }}
      />

    </div>
  );
};
