import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth, type User } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore
} from 'firebase/firestore';

export const OWNER_EMAIL = 'yashpostbox9666@gmail.com';
export const FIRESTORE_DATABASE_ID = import.meta.env.VITE_FIREBASE_DATABASE_ID || '(default)';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAlTN-zI4q0OXzqTOn95UcPyhatfM7Arzc',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'yash-exam-center-2026.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'yash-exam-center-2026',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'yash-exam-center-2026.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '905479694827',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:905479694827:web:ae83cce1e80a8a77ea91ae',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-NKTR021L9M'
};

export const isCloudSyncEnabled = (): boolean => {
  if (typeof window === 'undefined') return false;
  if (import.meta.env.MODE === 'test') return false;
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
};

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function getFirebaseApp(): FirebaseApp | null {
  if (!isCloudSyncEnabled()) return null;
  if (!cachedApp) {
    cachedApp = initializeApp(firebaseConfig);
  }
  return cachedApp;
}

export function getFirebaseAuth(): Auth | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!cachedAuth) {
    cachedAuth = getAuth(app);
  }
  return cachedAuth;
}

export function getFirebaseDb(): Firestore | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!cachedDb) {
    try {
      cachedDb = initializeFirestore(
        app,
        {
          localCache: persistentLocalCache({
            tabManager: persistentMultipleTabManager()
          })
        },
        FIRESTORE_DATABASE_ID
      );
    } catch {
      cachedDb = getFirestore(app, FIRESTORE_DATABASE_ID);
    }
  }
  return cachedDb;
}

export function isOwnerUser(user: User | null): boolean {
  if (!user || !user.email) return false;
  return user.email.toLowerCase() === OWNER_EMAIL.toLowerCase() && user.emailVerified;
}
