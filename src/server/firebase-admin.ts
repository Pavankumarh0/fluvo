import "server-only";
import { cert, getApps, initializeApp, applicationDefault, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { errors } from "./http";

let app: App | null = null;
let db: Firestore | null = null;

/**
 * Hosting dashboards (Vercel etc.) mangle multi-line private keys in different
 * ways: wrapping quotes, literal "\n" sequences, CRLF. Accept all of them.
 */
export function normalizePrivateKey(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  let key = raw.trim();
  if ((key.startsWith('"') && key.endsWith('"')) || (key.startsWith("'") && key.endsWith("'"))) {
    key = key.slice(1, -1);
  }
  return key.replace(/\\r/g, "").replace(/\\n/g, "\n").replace(/\r\n/g, "\n").trim() + "\n";
}

/** Optional alternative: the whole service-account JSON (raw or base64) in FIREBASE_SERVICE_ACCOUNT. */
function serviceAccountFromEnv(): { project_id?: string; client_email?: string; private_key?: string } | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
  if (!raw) return null;
  try {
    return JSON.parse(raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8"));
  } catch {
    throw errors.notConfigured("Firebase Admin (FIREBASE_SERVICE_ACCOUNT is not valid JSON)");
  }
}

function initAdmin(): App {
  if (app) return app;
  const existing = getApps()[0];
  if (existing) {
    app = existing;
    return app;
  }

  const fromJson = serviceAccountFromEnv();
  const projectId = fromJson?.project_id ?? process.env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = fromJson?.client_email ?? process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = normalizePrivateKey(fromJson?.private_key ?? process.env.FIREBASE_PRIVATE_KEY);
  const storageBucket = process.env.FIREBASE_STORAGE_BUCKET?.trim() || undefined;

  if (projectId && clientEmail && privateKey) {
    let credential;
    try {
      credential = cert({ projectId, clientEmail, privateKey });
    } catch {
      throw errors.notConfigured("Firebase Admin (FIREBASE_PRIVATE_KEY could not be parsed)");
    }
    app = initializeApp({ credential, projectId, storageBucket });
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

// firebase-admin is an external package shared by the whole process, but this
// module can be instantiated more than once (one copy per route bundle, HMR).
// Firestore.settings() may only be called once per instance, so remember the
// configured instance process-wide instead of per module copy.
const shared = globalThis as typeof globalThis & { __fluvoDb?: Firestore };

export function adminDb(): Firestore {
  if (db) return db;
  if (!shared.__fluvoDb) {
    const instance = getFirestore(initAdmin());
    try {
      instance.settings({ ignoreUndefinedProperties: true });
    } catch {
      // Already configured by another copy of this module — settings are identical.
    }
    shared.__fluvoDb = instance;
  }
  db = shared.__fluvoDb;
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
