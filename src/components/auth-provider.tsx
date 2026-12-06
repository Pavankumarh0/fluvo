"use client";

import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as fbSignOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, errorMessage } from "@/lib/api-client";
import { firebaseAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import type { Profile } from "@/lib/types";

interface AuthContextValue {
  configured: boolean;
  user: User | null;
  /** True until Firebase reports the initial auth state. */
  initialising: boolean;
  profile: Profile | null;
  profileError: string | null;
  refreshProfile: () => Promise<Profile | null>;
  updateProfileData: (patch: Partial<Profile>) => Promise<Profile>;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const AUTH_ERRORS: Record<string, string> = {
  "auth/invalid-credential": "That email and password don't match. Please try again.",
  "auth/wrong-password": "That email and password don't match. Please try again.",
  "auth/user-not-found": "No account found with that email.",
  "auth/email-already-in-use": "An account already exists with this email. Try signing in.",
  "auth/weak-password": "Use a password with at least 6 characters.",
  "auth/invalid-email": "Please enter a valid email address.",
  "auth/popup-closed-by-user": "Google sign-in was closed before finishing.",
  "auth/popup-blocked": "Your browser blocked the sign-in popup. Allow popups and try again.",
  "auth/network-request-failed": "Network problem. Check your connection and try again.",
  "auth/too-many-requests": "Too many attempts. Please wait a few minutes and try again.",
  "auth/operation-not-allowed": "This sign-in method isn't enabled yet in Firebase.",
};

export function authErrorMessage(err: unknown): string {
  const code = (err as { code?: string })?.code;
  return (code && AUTH_ERRORS[code]) || errorMessage(err);
}

/**
 * Auth state shared across provider instances. Each product area (app, sign-in,
 * onboarding) mounts its own provider so marketing pages never load Firebase;
 * this cache makes moving between areas instant instead of re-initialising.
 */
const shared: { ready: boolean; user: User | null; profile: Profile | null } = { ready: false, user: null, profile: null };

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const configured = isFirebaseConfigured();
  const [user, setUserState] = useState<User | null>(() => shared.user);
  const [initialising, setInitialising] = useState(() => configured && !shared.ready);
  const [profile, setProfileState] = useState<Profile | null>(() => shared.profile);
  const [profileError, setProfileError] = useState<string | null>(null);

  const setUser = useCallback((u: User | null) => {
    shared.user = u;
    setUserState(u);
  }, []);
  const setProfile = useCallback((p: Profile | null) => {
    shared.profile = p;
    setProfileState(p);
  }, []);

  const refreshProfile = useCallback(async () => {
    try {
      setProfileError(null);
      const { profile } = await api.get<{ profile: Profile }>("/api/profile");
      setProfile(profile);
      return profile;
    } catch (err) {
      setProfileError(errorMessage(err));
      return null;
    }
  }, [setProfile]);

  useEffect(() => {
    const auth = firebaseAuth();
    if (!auth) return;
    return onAuthStateChanged(auth, async (u) => {
      const sameUser = shared.ready && shared.user?.uid === u?.uid;
      setUser(u);
      if (!u) setProfile(null);
      else if (!(sameUser && shared.profile)) await refreshProfile();
      shared.ready = true;
      setInitialising(false);
    });
  }, [refreshProfile, setProfile, setUser]);

  const updateProfileData = useCallback(async (patch: Partial<Profile>) => {
    const { profile } = await api.send<{ profile: Profile }>("/api/profile", "PATCH", patch);
    setProfile(profile);
    return profile;
  }, [setProfile]);

  const value = useMemo<AuthContextValue>(() => {
    const auth = () => {
      const a = firebaseAuth();
      if (!a) throw new Error("Firebase is not configured.");
      return a;
    };
    return {
      configured,
      user,
      initialising,
      profile,
      profileError,
      refreshProfile,
      updateProfileData,
      async signInWithGoogle() {
        await signInWithPopup(auth(), new GoogleAuthProvider());
      },
      async signInWithEmail(email, password) {
        await signInWithEmailAndPassword(auth(), email, password);
      },
      async signUpWithEmail(name, email, password) {
        const cred = await createUserWithEmailAndPassword(auth(), email, password);
        await updateProfile(cred.user, { displayName: name });
        await cred.user.getIdToken(true); // refresh token so the server sees the name
        await updateProfileData({ displayName: name });
      },
      async resetPassword(email) {
        await sendPasswordResetEmail(auth(), email);
      },
      async signOut() {
        await fbSignOut(auth());
      },
    };
  }, [configured, user, initialising, profile, profileError, refreshProfile, updateProfileData]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
