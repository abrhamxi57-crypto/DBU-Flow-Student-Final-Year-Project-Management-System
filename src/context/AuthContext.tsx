import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import { apiClient, extractApiError, setApiBearerToken } from '../services/apiClient';
import type { AuthUser } from '../types';
import type { UserRole } from '../utils/domainRules';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  loginWithPassword: (email: string, password: string) => Promise<AuthUser>;
  loginWithGoogle: () => Promise<AuthUser>;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function getRoleHomePath(role: UserRole): string {
  switch (role) {
    case 'DEPARTMENT_HEAD':
      return '/admin/dashboard';
    case 'ADVISOR':
      return '/advisor/dashboard';
    case 'EXAMINER':
      return '/examiner/dashboard';
    case 'STUDENT':
    default:
      return '/student/dashboard';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    const res = await apiClient.get<{ user: AuthUser }>('/auth/me');
    setUser(res.data.user);
  }, []);

  // Listen for Firebase Auth session restoration (Google Sign-In) or HttpOnly JWT session
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const idToken = await firebaseUser.getIdToken();
          setApiBearerToken(idToken);
          const res = await apiClient.get<{ user: AuthUser }>('/auth/me');
          if (active) setUser(res.data.user);
        } catch {
          setApiBearerToken(null);
          if (active) setUser(null);
        }
      } else {
        try {
          const sessionRes = await apiClient.get<{ authenticated: boolean; user: AuthUser | null }>(
            '/auth/session'
          );
          if (active) {
            setUser(sessionRes.data.authenticated ? sessionRes.data.user : null);
          }
        } catch {
          if (active) setUser(null);
        }
      }
      if (active) setLoading(false);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const loginWithPassword = useCallback(async (email: string, password: string) => {
    try {
      const res = await apiClient.post<{ token: string; user: AuthUser }>('/auth/login', {
        email,
        password,
      });
      setApiBearerToken(res.data.token);
      const profileRes = await apiClient.get<{ user: AuthUser }>('/auth/me');
      setUser(profileRes.data.user);
      return profileRes.data.user;
    } catch (err) {
      throw new Error(extractApiError(err, 'Unable to sign in.'));
    }
  }, []);

  const loginWithGoogle = useCallback(async () => {
    try {
      const credential = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await credential.user.getIdToken();
      setApiBearerToken(idToken);
      const profileRes = await apiClient.get<{ user: AuthUser }>('/auth/me');
      setUser(profileRes.data.user);
      return profileRes.data.user;
    } catch (err) {
      throw new Error(extractApiError(err, 'Google Sign-In was cancelled or failed.'));
    }
  }, []);

  const logout = useCallback(async () => {
    setApiBearerToken(null);
    setUser(null);
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Ignore logout network errors
    }
    try {
      if (auth.currentUser) {
        await firebaseSignOut(auth);
      }
    } catch {
      // Ignore sign-out errors when logged in via local JWT
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        loginWithPassword,
        loginWithGoogle,
        refreshProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
