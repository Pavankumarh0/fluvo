import "server-only";
import { cert, getApps, initializeApp, applicationDefault, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { errors } from "./http";

let app: App | null = null;
let db: Firestore | null = null;

function initAdmin(): App {
  if (app) return app;
  const existing = getApps()[0];
  if (existing) {
    app = existing;
    return app;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  // Private keys pasted into .env usually have literal "\n" sequences.
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  const storageBucket = process.env.FIREBASE_STORAGE_BUCKET;

  if (projectId && clientEmail && privateKey) {
    app = initializeApp({ credential: cert({ projectId, clientEmail, privateKey }), projectId, storageBucket });
  } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.K_SERVICE) {
    // Running on Google Cloud or with a service-account file path.
    app = initializeApp({ credential: applicationDefault(), projectId, storageBucket });
  } else {
    throw errors.notConfigured("Firebase Admin");
  }
  return app;
}

export function adminAuth() {
  return getAuth(initAdmin());
}

export function adminDb(): Firestore {
  if (db) return db;
  db = getFirestore(initAdmin());
  db.settings({ ignoreUndefinedProperties: true });
  return db;
}

/** Cloud Storage is optional (it requires the Blaze plan on new Firebase projects). */
export function hasBucket(): boolean {
  return Boolean(process.env.FIREBASE_STORAGE_BUCKET);
}

export function adminBucket() {
  if (!process.env.FIREBASE_STORAGE_BUCKET) throw errors.notConfigured("Firebase Storage");
  return getStorage(initAdmin()).bucket(process.env.FIREBASE_STORAGE_BUCKET);
}
