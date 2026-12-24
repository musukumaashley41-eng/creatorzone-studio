import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  LIMITS,
  type BillingCycle,
  type BrandKitRecord,
  type CreationRecord,
  type PlanId,
  type PurchaseRecord,
  type UserProfile,
} from '../types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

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
  path: string | null,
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

export function clamp(val: string, max: number): string {
  return val.trim().slice(0, max);
}

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutUser() {
  return signOut(auth);
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const profile: UserProfile = {
      ownerId: user.uid,
      displayName: clamp(user.displayName || 'Creator', LIMITS.DISPLAY_NAME_MAX) || 'Creator',
      email: clamp(user.email || '', LIMITS.EMAIL_MAX),
      plan: 'free',
      billingCycle: 'monthly',
      defaultHandle: '',
      defaultNiche: '',
      brandVoice: 'Editorial',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profile);
    return profile;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateUserPlan(
  userId: string,
  plan: PlanId,
  billingCycle: BillingCycle,
): Promise<void> {
  const path = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      plan,
      billingCycle,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateUserDefaults(
  userId: string,
  defaults: { defaultHandle: string; defaultNiche: string; brandVoice: string },
): Promise<void> {
  const path = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      defaultHandle: clamp(defaults.defaultHandle, LIMITS.HANDLE_MAX),
      defaultNiche: clamp(defaults.defaultNiche, LIMITS.NICHE_MAX),
      brandVoice: clamp(defaults.brandVoice, LIMITS.BRAND_VOICE_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function listCreations(userId: string): Promise<CreationRecord[]> {
  const path = 'creations';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', userId),
      limit(60),
    );
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CreationRecord, 'id'>) }));
    return rows.sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

function toMillis(ts: unknown): number {
  if (!ts) return 0;
  if (ts instanceof Date) return ts.getTime();
  if (
    typeof ts === 'object' &&
    'toMillis' in ts &&
    typeof (ts as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export async function saveCreation(
  userId: string,
  input: Omit<CreationRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): Promise<CreationRecord> {
  const path = 'creations';
  const payload = {
    ownerId: userId,
    type: input.type,
    title: clamp(input.title, LIMITS.TITLE_MAX) || 'Untitled creation',
    platform: clamp(input.platform, LIMITS.PLATFORM_MAX) || 'Instagram',
    templateId: clamp(input.templateId, LIMITS.TEMPLATE_ID_MAX) || 'none',
    isFavorite: Boolean(input.isFavorite),
    bodyText: clamp(input.bodyText, LIMITS.BODY_TEXT_MAX),
    metaKicker: clamp(input.metaKicker, LIMITS.KICKER_MAX),
    metaSubline: clamp(input.metaSubline, LIMITS.SUBLINE_MAX),
    metaFooter: clamp(input.metaFooter, LIMITS.FOOTER_MAX),
    aspectRatio: input.aspectRatio,
    fontStyle: input.fontStyle,
    align: input.align,
    scrimOpacity: Math.min(Math.max(Number(input.scrimOpacity) || 0, 0), 1),
    accentHex: clamp(input.accentHex, LIMITS.ACCENT_HEX_MAX) || '#1E40AF',
    tags: input.tags
      .filter((t) => typeof t === 'string' && t.trim().length > 0)
      .slice(0, LIMITS.TAGS_MAX)
      .map((t) => t.trim().slice(0, 48)),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    const docRef = await addDoc(collection(db, path), payload);
    return { id: docRef.id, ...payload, createdAt: new Date(), updatedAt: new Date() };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function toggleCreationFavorite(id: string, isFavorite: boolean): Promise<void> {
  const path = `creations/${id}`;
  try {
    await updateDoc(doc(db, 'creations', id), {
      isFavorite: !isFavorite,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteCreation(id: string): Promise<void> {
  const path = `creations/${id}`;
  try {
    await deleteDoc(doc(db, 'creations', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function listPurchases(userId: string): Promise<PurchaseRecord[]> {
  const path = 'purchases';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', userId),
      limit(50),
    );
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PurchaseRecord, 'id'>) }));
    return rows.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function recordPurchase(
  userId: string,
  input: {
    itemType: 'template' | 'subscription';
    itemId: string;
    itemTitle: string;
    amountCents: number;
  },
): Promise<PurchaseRecord> {
  const path = 'purchases';
  const payload = {
    ownerId: userId,
    itemType: input.itemType,
    itemId: clamp(input.itemId, 64).replace(/[^a-zA-Z0-9_-]/g, '-'),
    itemTitle: clamp(input.itemTitle, LIMITS.TITLE_MAX) || 'Presskit Unlock',
    amountCents: Math.max(0, Math.round(input.amountCents)),
    currency: 'USD' as const,
    status: 'completed' as const,
    createdAt: serverTimestamp(),
  };
  try {
    const docRef = await addDoc(collection(db, path), payload);
    return { id: docRef.id, ...payload, createdAt: new Date() };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function listBrandKits(userId: string): Promise<BrandKitRecord[]> {
  const path = 'brandKits';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', userId),
      limit(20),
    );
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BrandKitRecord, 'id'>) }));
    return rows.sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveBrandKit(
  userId: string,
  input: Omit<BrandKitRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): Promise<BrandKitRecord> {
  const path = 'brandKits';
  const payload = {
    ownerId: userId,
    name: clamp(input.name, LIMITS.KIT_NAME_MAX) || 'Default Kit',
    handle: clamp(input.handle, LIMITS.HANDLE_MAX),
    tone: clamp(input.tone, LIMITS.KIT_TONE_MAX) || 'Editorial',
    niche: clamp(input.niche, LIMITS.NICHE_MAX),
    audience: clamp(input.audience, LIMITS.KIT_AUDIENCE_MAX),
    primaryColor: clamp(input.primaryColor, LIMITS.ACCENT_HEX_MAX) || '#1E40AF',
    fontStyle: input.fontStyle,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    const docRef = await addDoc(collection(db, path), payload);
    return { id: docRef.id, ...payload, createdAt: new Date(), updatedAt: new Date() };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteBrandKit(id: string): Promise<void> {
  const path = `brandKits/${id}`;
  try {
    await deleteDoc(doc(db, 'brandKits', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
