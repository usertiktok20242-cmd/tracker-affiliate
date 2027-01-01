import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  FIELD_LIMITS,
  PLATFORMS,
  PRODUCT_CATEGORIES,
  type Platform,
  type ProductCategory,
  type VideoRecord,
  type VideoRecordInput,
} from '../types/affiliate';
import { db, handleFirestoreError, OperationType } from './firebase';

function videosCollectionPath(userId: string): string {
  return `users/${userId}/videos`;
}

function clampNonNegInt(value: number, maxVal: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.min(Math.round(value), maxVal);
}

function clampNonNegCurrency(value: number, maxVal: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  const rounded = Math.round(value * 100) / 100;
  return Math.min(rounded, maxVal);
}

function sanitizeVideoInput(input: VideoRecordInput): VideoRecordInput {
  const accountId = input.accountId.trim();
  const accountName = input.accountName.trim().slice(0, FIELD_LIMITS.accountNameMax);
  const tarikh = input.tarikh.trim();
  const produk = input.produk.trim().slice(0, FIELD_LIMITS.productMax);
  const hook = input.hook.trim().slice(0, FIELD_LIMITS.hookMax);
  const platform: Platform = PLATFORMS.includes(input.platform) ? input.platform : 'TikTok';
  const kategori: ProductCategory = PRODUCT_CATEGORIES.includes(input.kategori)
    ? input.kategori
    : 'Lain-lain';

  if (!accountId || !FIELD_LIMITS.idPattern.test(accountId)) {
    throw new Error('Sila pilih akaun affiliate yang sah.');
  }
  if (!accountName) {
    throw new Error('Nama akaun diperlukan.');
  }
  if (!FIELD_LIMITS.datePattern.test(tarikh)) {
    throw new Error('Format tarikh tidak sah. Gunakan format YYYY-MM-DD.');
  }
  if (!produk) {
    throw new Error('Sila masukkan nama produk.');
  }
  if (!hook) {
    throw new Error('Sila masukkan ayat hook yang digunakan.');
  }

  return {
    accountId,
    accountName,
    platform,
    tarikh,
    produk,
    kategori,
    hook,
    views: clampNonNegInt(input.views, FIELD_LIMITS.viewsMax),
    klik: clampNonNegInt(input.klik, FIELD_LIMITS.klikMax),
    jualan: clampNonNegInt(input.jualan, FIELD_LIMITS.jualanMax),
    komisen: clampNonNegCurrency(input.komisen, FIELD_LIMITS.komisenMax),
  };
}

export function subscribeVideos(
  userId: string,
  onData: (videos: VideoRecord[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = videosCollectionPath(userId);
  const q = query(
    collection(db, path),
    where('ownerId', '==', userId),
    limit(500)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: VideoRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId ?? userId),
          accountId: String(data.accountId ?? ''),
          accountName: String(data.accountName ?? ''),
          platform: (PLATFORMS.includes(data.platform) ? data.platform : 'TikTok') as Platform,
          tarikh: String(data.tarikh ?? ''),
          produk: String(data.produk ?? ''),
          kategori: (PRODUCT_CATEGORIES.includes(data.kategori)
            ? data.kategori
            : 'Lain-lain') as ProductCategory,
          hook: String(data.hook ?? ''),
          views: Number(data.views ?? 0),
          klik: Number(data.klik ?? 0),
          jualan: Number(data.jualan ?? 0),
          komisen: Number(data.komisen ?? 0),
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });
      // Sort newest date first, then newest createdAt timestamp
      items.sort((a, b) => {
        if (b.tarikh !== a.tarikh) return b.tarikh.localeCompare(a.tarikh);
        const aMs = a.createdAt?.toMillis?.() ?? 0;
        const bMs = b.createdAt?.toMillis?.() ?? 0;
        return bMs - aMs;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createVideo(
  userId: string,
  input: VideoRecordInput
): Promise<string> {
  const clean = sanitizeVideoInput(input);
  const path = videosCollectionPath(userId);
  try {
    const docRef = await addDoc(collection(db, path), {
      ownerId: userId,
      ...clean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateVideo(
  userId: string,
  videoId: string,
  existingAccountId: string,
  input: VideoRecordInput
): Promise<void> {
  const clean = sanitizeVideoInput(input);
  const path = `${videosCollectionPath(userId)}/${videoId}`;
  const payload =
    clean.accountId === existingAccountId
      ? {
          accountName: clean.accountName,
          platform: clean.platform,
          tarikh: clean.tarikh,
          produk: clean.produk,
          kategori: clean.kategori,
          hook: clean.hook,
          views: clean.views,
          klik: clean.klik,
          jualan: clean.jualan,
          komisen: clean.komisen,
          updatedAt: serverTimestamp(),
        }
      : {
          ...clean,
          updatedAt: serverTimestamp(),
        };

  try {
    await updateDoc(doc(db, path), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteVideo(
  userId: string,
  videoId: string
): Promise<void> {
  const path = `${videosCollectionPath(userId)}/${videoId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
