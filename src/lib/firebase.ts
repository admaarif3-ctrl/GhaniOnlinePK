import { initializeApp } from 'firebase/app';
import {
  EmailAuthProvider,
  getAuth,
  GoogleAuthProvider,
  reload,
  type User,
} from 'firebase/auth';
import { doc, getDocFromServer, initializeFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

export const ADMIN_EMAIL = 'admaarif3@gmail.com';

const resolvedFirebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || firebaseConfig.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || firebaseConfig.authDomain,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || firebaseConfig.databaseURL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || firebaseConfig.projectId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || firebaseConfig.storageBucket,
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || firebaseConfig.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || firebaseConfig.appId,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || firebaseConfig.measurementId,
};

export const FIREBASE_PROJECT_ID = resolvedFirebaseConfig.projectId;
export const FIREBASE_AUTH_DOMAIN = resolvedFirebaseConfig.authDomain;
export const FIREBASE_STORAGE_BUCKET = resolvedFirebaseConfig.storageBucket;
export const FIREBASE_API_KEY = resolvedFirebaseConfig.apiKey;

const app = initializeApp(resolvedFirebaseConfig);
const configuredDbId = (
  import.meta.env.VITE_FIREBASE_FIRESTORE_DB_ID ||
  firebaseConfig.firestoreDatabaseId ||
  ''
).trim();

const firestoreSettings = {
  experimentalAutoDetectLongPolling: true,
  ignoreUndefinedProperties: true,
};

export const db =
  configuredDbId && configuredDbId !== '(default)'
    ? initializeFirestore(app, firestoreSettings, configuredDbId)
    : initializeFirestore(app, firestoreSettings);
export const auth = getAuth(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({ prompt: 'select_account' });
export const EMAIL_PROVIDER_ID = EmailAuthProvider.PROVIDER_ID;

export function isOwnerAccountEmail(email: string | null | undefined): boolean {
  return Boolean(email && email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase());
}

export function formatSafeEmail(
  email: string | null | undefined,
  maskedLabel = 'Super Admin (Protected)'
): string {
  const clean = (email || '').trim();
  if (!clean) return '';
  if (isOwnerAccountEmail(clean)) return maskedLabel;
  return clean;
}

export function formatSafeIdentityName(
  displayName: string | null | undefined,
  email: string | null | undefined,
  fallbackLabel = 'Customer'
): string {
  if (isOwnerAccountEmail(email)) {
    return 'Ghani Owner';
  }
  const cleanName = (displayName || '').trim();
  if (cleanName) return cleanName;
  return formatSafeEmail(email) || fallbackLabel;
}

export function getResolvedUserEmail(user: User | null | undefined): string {
  if (!user) return '';
  const direct = (user.email || '').trim();
  if (direct) return direct;
  const fromProvider = user.providerData?.find((p) => Boolean(p?.email))?.email || '';
  return fromProvider.trim();
}

export interface ParsedAuthError {
  code: string;
  message: string;
  isUnauthorizedDomain: boolean;
  hostname: string;
}

export function parseFirebaseAuthError(error: unknown): ParsedAuthError {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const rawMessage = error instanceof Error ? error.message : String(error || 'Authentication failed.');
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  const isUnauthorizedDomain =
    code === 'auth/unauthorized-domain' || rawMessage.includes('auth/unauthorized-domain');

  if (isUnauthorizedDomain) {
    return {
      code: 'auth/unauthorized-domain',
      message: `Domain "${hostname || 'this host'}" is not yet authorized for Google Sign-In in Firebase Console (${FIREBASE_PROJECT_ID} -> Authentication -> Settings -> Authorized domains). You can sign in right away with Email & Password below.`,
      isUnauthorizedDomain: true,
      hostname,
    };
  }
  if (code === 'auth/operation-not-allowed') {
    return {
      code,
      message: `Enable this sign-in method in Firebase Console (${FIREBASE_PROJECT_ID} -> Authentication -> Sign-in method).`,
      isUnauthorizedDomain: false,
      hostname,
    };
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return {
      code,
      message: 'Incorrect email or password. Please check your credentials or reset your password.',
      isUnauthorizedDomain: false,
      hostname,
    };
  }
  if (code === 'auth/email-already-in-use') {
    return {
      code,
      message: 'An account with this email already exists. Sign in or reset your password.',
      isUnauthorizedDomain: false,
      hostname,
    };
  }
  if (code === 'auth/weak-password') {
    return {
      code,
      message: 'Password must be at least 6 characters.',
      isUnauthorizedDomain: false,
      hostname,
    };
  }
  if (code === 'auth/too-many-requests') {
    return {
      code,
      message: 'Too many login attempts. Wait a moment and try again.',
      isUnauthorizedDomain: false,
      hostname,
    };
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return {
      code,
      message: 'Google sign-in popup was closed before completing.',
      isUnauthorizedDomain: false,
      hostname,
    };
  }
  return {
    code,
    message: rawMessage,
    isUnauthorizedDomain: false,
    hostname,
  };
}

export interface AuthVerificationSnapshot {
  uid: string;
  email: string;
  emailVerified: boolean;
  tokenEmailVerified: boolean;
  signInProvider: string | null;
  providerIds: string[];
  hasGoogleProvider: boolean;
  isVerifiedGoogleAccount: boolean;
  isAccountVerified: boolean;
  lastRefreshedAt: string;
}

export async function inspectAndRefreshAuthUser(
  targetUser: User,
  forceRefresh = true
): Promise<AuthVerificationSnapshot> {
  try {
    await reload(targetUser);
  } catch {
    // Keep going to inspect token claims even if profile reload hits a transient error
  }

  const freshUser = auth.currentUser ?? targetUser;
  let tokenEmailVerified = false;
  let signInProvider: string | null = null;
  let tokenEmail = '';

  try {
    await freshUser.getIdToken(forceRefresh);
    const tokenResult = await freshUser.getIdTokenResult(forceRefresh);
    tokenEmailVerified = tokenResult?.claims?.email_verified === true;
    signInProvider = tokenResult?.signInProvider ?? null;
    if (typeof tokenResult?.claims?.email === 'string') {
      tokenEmail = tokenResult.claims.email.trim();
    }
  } catch {
    // Token inspection falls back to user object properties if offline
  }

  const email = getResolvedUserEmail(freshUser) || tokenEmail;
  const emailVerified = Boolean(freshUser.emailVerified);
  const providerIds = (freshUser.providerData || []).map((p) => p.providerId).filter(Boolean);
  const hasGoogleProvider =
    signInProvider === 'google.com' || providerIds.includes('google.com');
  const isVerifiedGoogleAccount = signInProvider === 'google.com' && Boolean(email);
  const isAccountVerified = emailVerified || tokenEmailVerified || isVerifiedGoogleAccount;

  return {
    uid: freshUser.uid,
    email,
    emailVerified,
    tokenEmailVerified,
    signInProvider,
    providerIds,
    hasGoogleProvider,
    isVerifiedGoogleAccount,
    isAccountVerified,
    lastRefreshedAt: new Date().toISOString(),
  };
}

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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: formatSafeEmail(auth.currentUser?.email) || null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: formatSafeEmail(provider.email) || null,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export type FirestoreConnectionStatus = 'checking' | 'connected' | 'unconfigured' | 'offline';

export function isFirestoreConnectionError(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error || '').toLowerCase();
  return (
    code === 'unavailable' ||
    code === 'permission-denied' ||
    msg.includes('the client is offline') ||
    msg.includes('missing or insufficient permissions') ||
    msg.includes('permission denied')
  );
}

export async function testConnection(): Promise<FirestoreConnectionStatus> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return 'connected';
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code || '')
        : '';
    const msg = error instanceof Error ? error.message : String(error || '');

    if (code === 'permission-denied') {
      return 'connected';
    }

    if (code === 'unavailable' || msg.includes('the client is offline')) {
      try {
        const dbSegment = encodeURIComponent(configuredDbId || '(default)');
        const resp = await fetch(
          `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FIREBASE_PROJECT_ID)}/databases/${dbSegment}/documents/settings/storefront?key=${encodeURIComponent(FIREBASE_API_KEY)}`
        );
        if (resp.ok || resp.status === 404) {
          return 'connected';
        }
        const payload = (await resp.json().catch(() => null)) as {
          error?: { status?: string; details?: Array<{ reason?: string }> };
        } | null;
        const reason = payload?.error?.details?.[0]?.reason;
        if (resp.status === 403 && (reason === 'ACCESS_DENIED' || payload?.error?.status === 'PERMISSION_DENIED')) {
          return 'unconfigured';
        }
      } catch {
        // Network unreachable
      }
      return 'offline';
    }

    return 'offline';
  }
}

