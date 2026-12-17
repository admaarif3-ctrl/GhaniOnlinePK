import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, reload, type User } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

export const ADMIN_EMAIL = 'admaarif3@gmail.com';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({ prompt: 'select_account' });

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

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration: client is offline.');
    }
  }
}

void testConnection();
