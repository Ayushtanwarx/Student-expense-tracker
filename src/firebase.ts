import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { UserProfile } from './types/expense';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

/**
 * Syncs compact, non-blob profile metadata to Firestore for Google-authenticated users.
 * Enforces blueprint field length limits and omits base64 photoUrl values.
 */
export async function syncGoogleUserProfileToFirestore(
  profile: UserProfile,
  email: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) return;

  const safePhoto =
    profile.photoUrl && /^https:\/\/.{1,490}$/.test(profile.photoUrl)
      ? profile.photoUrl
      : '';

  const path = `users/${uid}`;
  const docRef = doc(db, 'users', uid);

  const sharedFields = {
    name: (profile.name || 'Student').trim().slice(0, 60) || 'Student',
    email: (email || auth.currentUser.email || '').trim().slice(0, 160),
    mobile: (profile.mobile || '').trim().slice(0, 20),
    institution: (profile.institution || '').trim().slice(0, 80),
    courseOrGrade: (profile.courseOrGrade || '').trim().slice(0, 60),
    avatarId: (profile.avatarId || 'violet').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'violet',
    photoUrl: safePhoto,
    updatedAt: serverTimestamp(),
  };

  let snapExists = false;
  try {
    const snap = await getDoc(docRef);
    snapExists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  try {
    if (snapExists) {
      await updateDoc(docRef, sharedFields);
    } else {
      await setDoc(docRef, {
        uid,
        ...sharedFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, snapExists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}
