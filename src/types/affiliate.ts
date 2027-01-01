import type { Timestamp } from 'firebase/firestore';

export type Platform = 'TikTok' | 'Shopee Video' | 'Threads';

export const PLATFORMS: readonly Platform[] = ['TikTok', 'Shopee Video', 'Threads'] as const;

export type ProductCategory =
  | 'Minyak wangi'
  | 'Pencuci muka'
  | 'Shampoo'
  | 'Makanan/Tepung'
  | 'Baju kurung/Baju raya'
  | 'Lain-lain';

export const PRODUCT_CATEGORIES: readonly ProductCategory[] = [
  'Minyak wangi',
  'Pencuci muka',
  'Shampoo',
  'Makanan/Tepung',
  'Baju kurung/Baju raya',
  'Lain-lain',
] as const;

export const WEEKLY_TARGET_RM = 166;
export const MONTHLY_TARGET_RM = 662;

// Synchronized verbatim with firebase-blueprint.json
export const FIELD_LIMITS = {
  idMax: 128,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  datePattern: /^\d{4}-\d{2}-\d{2}$/,
  accountNameMax: 80,
  nicheMax: 120,
  productMax: 120,
  hookMax: 240,
  viewsMax: 1000000000,
  klikMax: 100000000,
  jualanMax: 10000000,
  komisenMax: 10000000,
} as const;

export interface AffiliateAccount {
  id: string;
  ownerId: string;
  nama: string;
  platform: Platform;
  niche: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AffiliateAccountInput {
  nama: string;
  platform: Platform;
  niche: string;
}

export interface VideoRecord {
  id: string;
  ownerId: string;
  accountId: string;
  accountName: string;
  platform: Platform;
  tarikh: string;
  produk: string;
  kategori: ProductCategory;
  hook: string;
  views: number;
  klik: number;
  jualan: number;
  komisen: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface VideoRecordInput {
  accountId: string;
  accountName: string;
  platform: Platform;
  tarikh: string;
  produk: string;
  kategori: ProductCategory;
  hook: string;
  views: number;
  klik: number;
  jualan: number;
  komisen: number;
}

export type AppScreen = 'rekod' | 'akaun' | 'komisen' | 'analisis';
