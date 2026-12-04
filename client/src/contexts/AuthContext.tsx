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
import {
  api,
  clearStoredGuestSession,
  ensureGuestSession,
  getStoredDevUser,
  setStoredDevUser,
} from '@/lib/api';
import { formatAuthError } from '@/lib/utils';

export interface AuthUser {
  uid: string;
  email: string;
  displayName: string;
  isDevMode: boolean;
  isGuest: boolean;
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
  enterGuestMode: () => Promise<void>;
  resetGuestWorkspace: () => Promise<void>;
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

  const enterGuestMode = React.useCallback(async () => {
    const guest = await ensureGuestSession();
    setUser({
      uid: guest.guestId,
      email: 'guest-demo@careerpilot.ai',
      displayName: 'Guest Judge',
      isDevMode: false,
      isGuest: true,
    });
    await refreshProfile();
  }, [refreshProfile]);

  const resetGuestWorkspace = React.useCallback(async () => {
    await api.resetGuestSession();
    await refreshProfile();
  }, [refreshProfile]);

  React.useEffect(() => {
    let active = true;

    const activateGuestFallback = async () => {
      try {
        const guest = await ensureGuestSession();
        if (!active) return;
        setUser({
          uid: guest.guestId,
          email: 'guest-demo@careerpilot.ai',
          displayName: 'Guest Judge',
          isDevMode: false,
          isGuest: true,
        });
        await refreshProfile();
      } catch {
        if (!active) return;
        setUser(null);
        setProfile(null);
        setAccount(null);
      } finally {
        if (active) setLoading(false);
      }
    };

    if (auth && isFirebaseConfigured) {
      const unsub = onAuthStateChanged(auth, async (fbUser) => {
        if (!active) return;
        if (fbUser) {
          clearStoredGuestSession();
          setUser({
            uid: fbUser.uid,
            email: fbUser.email || '',
            displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'Student',
            isDevMode: false,
            isGuest: false,
          });
          await refreshProfile();
          if (active) setLoading(false);
        } else {
          await activateGuestFallback();
        }
      });
      return () => {
        active = false;
        unsub();
      };
    }

    const devUser = getStoredDevUser();
    if (devUser) {
      setUser({ ...devUser, isDevMode: true, isGuest: false });
      refreshProfile().finally(() => {
        if (active) setLoading(false);
      });
    } else {
      activateGuestFallback();
    }
    return () => {
      active = false;
    };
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
      clearStoredGuestSession();
      setUser({
        uid: cred.user.uid,
        email: cred.user.email || email,
        displayName: name.trim() || email.split('@')[0],
        isDevMode: false,
        isGuest: false,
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
      clearStoredGuestSession();
      setUser({
        uid: cred.user.uid,
        email: cred.user.email || email,
        displayName: cred.user.displayName || email.split('@')[0],
        isDevMode: false,
        isGuest: false,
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
      clearStoredGuestSession();
      setUser({
        uid: cred.user.uid,
        email: cred.user.email || '',
        displayName: cred.user.displayName || cred.user.email?.split('@')[0] || 'Student',
        isDevMode: false,
        isGuest: false,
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
    setUser({ ...devUser, isDevMode: true, isGuest: false });
    await refreshProfile();
  };

  const logout = async () => {
    if (auth && isFirebaseConfigured && auth.currentUser) {
      await signOut(auth);
    }
    setStoredDevUser(null);
    await enterGuestMode();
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
        enterGuestMode,
        resetGuestWorkspace,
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
