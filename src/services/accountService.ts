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
  type AffiliateAccount,
  type AffiliateAccountInput,
  type Platform,
} from '../types/affiliate';
import { db, handleFirestoreError, OperationType } from './firebase';

function accountsCollectionPath(userId: string): string {
  return `users/${userId}/accounts`;
}

function sanitizeAccountInput(input: AffiliateAccountInput): AffiliateAccountInput {
  const nama = input.nama.trim().slice(0, FIELD_LIMITS.accountNameMax);
  const niche = input.niche.trim().slice(0, FIELD_LIMITS.nicheMax);
  const platform: Platform = PLATFORMS.includes(input.platform) ? input.platform : 'TikTok';

  if (!nama) {
    throw new Error('Sila masukkan nama akaun.');
  }
  if (!niche) {
    throw new Error('Sila masukkan niche produk.');
  }

  return { nama, platform, niche };
}

export function subscribeAccounts(
  userId: string,
  onData: (accounts: AffiliateAccount[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = accountsCollectionPath(userId);
  const q = query(
    collection(db, path),
    where('ownerId', '==', userId),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: AffiliateAccount[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId ?? userId),
          nama: String(data.nama ?? ''),
          platform: (PLATFORMS.includes(data.platform) ? data.platform : 'TikTok') as Platform,
          niche: String(data.niche ?? ''),
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });
      items.sort((a, b) => a.nama.localeCompare(b.nama, 'ms'));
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

export async function createAccount(
  userId: string,
  input: AffiliateAccountInput
): Promise<string> {
  const clean = sanitizeAccountInput(input);
  const path = accountsCollectionPath(userId);
  try {
    const docRef = await addDoc(collection(db, path), {
      ownerId: userId,
      nama: clean.nama,
      platform: clean.platform,
      niche: clean.niche,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAccount(
  userId: string,
  accountId: string,
  input: AffiliateAccountInput
): Promise<void> {
  const clean = sanitizeAccountInput(input);
  const path = `${accountsCollectionPath(userId)}/${accountId}`;
  try {
    await updateDoc(doc(db, path), {
      nama: clean.nama,
      platform: clean.platform,
      niche: clean.niche,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAccount(
  userId: string,
  accountId: string
): Promise<void> {
  const path = `${accountsCollectionPath(userId)}/${accountId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
