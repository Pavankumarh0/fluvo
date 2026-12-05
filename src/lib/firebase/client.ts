"use client";

import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";

/**
 * Browser Firebase is used for Authentication only. All Firestore and Storage
 * access goes through authenticated API routes, so security rules can deny
 * direct client access entirely. These NEXT_PUBLIC_ values are public
 * identifiers by design, not secrets.
 */
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const missingClientConfig = (): string[] =>
  Object.entries({
    NEXT_PUBLIC_FIREBASE_API_KEY: config.apiKey,
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: config.authDomain,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: config.projectId,
    NEXT_PUBLIC_FIREBASE_APP_ID: config.appId,
  })
    .filter(([, v]) => !v)
    .map(([k]) => k);

export const isFirebaseConfigured = () => missingClientConfig().length === 0;

let app: FirebaseApp | null = null;

export function firebaseAuth(): Auth | null {
  if (!isFirebaseConfigured()) return null;
  if (!app) app = getApps().length ? getApp() : initializeApp(config);
  return getAuth(app);
}
