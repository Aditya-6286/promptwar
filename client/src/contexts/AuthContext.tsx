import * as React from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import type { StudentProfile, UserAccount } from '@careerpilot/shared';
import { auth, isFirebaseConfigured } from '@/lib/firebase';
import { api, getStoredDevUser, setStoredDevUser } from '@/lib/api';
import { formatAuthError } from '@/lib/utils';

export interface AuthUser {
  uid: string;
  email: string;
  displayName: string;
  isDevMode: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  profile: StudentProfile | null;
  account: UserAccount | null;
  loading: boolean;
  firebaseConfigured: boolean;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  loginDevSandbox: (name: string, email: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  setProfile: React.Dispatch<React.SetStateAction<StudentProfile | null>>;
}

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [profile, setProfile] = React.useState<StudentProfile | null>(null);
  const [account, setAccount] = React.useState<UserAccount | null>(null);
  const [loading, setLoading] = React.useState(true);

  const refreshProfile = React.useCallback(async () => {
    try {
      const data = await api.getProfile();
      setAccount(data.account);
      setProfile(data.profile);
    } catch {
      setAccount(null);
      setProfile(null);
    }
  }, []);

  React.useEffect(() => {
    if (auth && isFirebaseConfigured) {
      const unsub = onAuthStateChanged(auth, async (fbUser) => {
        if (fbUser) {
          setUser({
            uid: fbUser.uid,
            email: fbUser.email || '',
            displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'Student',
            isDevMode: false,
          });
          await refreshProfile();
        } else {
          setUser(null);
          setProfile(null);
          setAccount(null);
        }
        setLoading(false);
      });
      return unsub;
    }

    // Check explicit local dev sandbox session (DEV only)
    const devUser = getStoredDevUser();
    if (devUser) {
      setUser({ ...devUser, isDevMode: true });
      refreshProfile().finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
    return undefined;
  }, [refreshProfile]);

  const signUp = async (name: string, email: string, password: string) => {
    if (!auth || !isFirebaseConfigured) {
      throw new Error(
        'Firebase Authentication is not configured. Add VITE_FIREBASE_* keys to .env.',
      );
    }
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim() });
      }
      setUser({
        uid: cred.user.uid,
        email: cred.user.email || email,
        displayName: name.trim() || email.split('@')[0],
        isDevMode: false,
      });
      await refreshProfile();
    } catch (err) {
      throw new Error(formatAuthError(err, 'Could not create account.'));
    }
  };

  const login = async (email: string, password: string) => {
    if (!auth || !isFirebaseConfigured) {
      throw new Error(
        'Firebase Authentication is not configured. Add VITE_FIREBASE_* keys to .env.',
      );
    }
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      setUser({
        uid: cred.user.uid,
        email: cred.user.email || email,
        displayName: cred.user.displayName || email.split('@')[0],
        isDevMode: false,
      });
      await refreshProfile();
    } catch (err) {
      throw new Error(formatAuthError(err, 'Login failed. Check your credentials.'));
    }
  };

  const loginWithGoogle = async () => {
    if (!auth || !isFirebaseConfigured) {
      throw new Error(
        'Firebase Authentication is not configured. Add VITE_FIREBASE_* keys to .env.',
      );
    }
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      setUser({
        uid: cred.user.uid,
        email: cred.user.email || '',
        displayName: cred.user.displayName || cred.user.email?.split('@')[0] || 'Student',
        isDevMode: false,
      });
      await refreshProfile();
    } catch (err) {
      throw new Error(formatAuthError(err, 'Google sign-in failed.'));
    }
  };

  const loginDevSandbox = async (name: string, email: string) => {
    if (!import.meta.env.DEV) {
      throw new Error('Local dev sandbox is disabled in production.');
    }
    const cleanEmail = email.trim().toLowerCase();
    const uid = `dev-${cleanEmail.replace(/[^a-z0-9]/g, '-')}`;
    const devUser = {
      uid,
      email: cleanEmail,
      displayName: name.trim() || cleanEmail.split('@')[0],
    };
    setStoredDevUser(devUser);
    setUser({ ...devUser, isDevMode: true });
    await refreshProfile();
  };

  const logout = async () => {
    if (auth && isFirebaseConfigured) {
      await signOut(auth);
    }
    setStoredDevUser(null);
    setUser(null);
    setProfile(null);
    setAccount(null);
  };

  const resetPassword = async (email: string) => {
    if (!auth || !isFirebaseConfigured) {
      throw new Error(
        'Firebase Authentication is not configured. Add VITE_FIREBASE_* keys to .env.',
      );
    }
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (err) {
      throw new Error(formatAuthError(err, 'Could not send password reset email.'));
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        account,
        loading,
        firebaseConfigured: isFirebaseConfigured,
        signUp,
        login,
        loginWithGoogle,
        loginDevSandbox,
        logout,
        resetPassword,
        refreshProfile,
        setProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
