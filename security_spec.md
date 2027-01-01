# Security Specification — Tracker Affiliate

## 1. Data Invariants
1. **Strict User Isolation**: Every document in `/users/{userId}/accounts/{accountId}` and `/users/{userId}/videos/{videoId}` is private to `request.auth.uid == userId` with `request.auth.token.email_verified == true`.
2. **Owner Field Integrity**: `ownerId` MUST match `request.auth.uid` on `create` and remain immutable on `update`.
3. **Referential Integrity on Video Create**: Creating a `VideoRecord` requires the referenced `accountId` document to exist under `/users/{userId}/accounts/{accountId}` and belong to the same owner.
4. **Immutable Temporal Anchor**: `createdAt` must equal `request.time` on `create` and remain unchanged on `update`; `updatedAt` must equal `request.time` on both `create` and `update`.
5. **Strict Key Allowlists**: Both `create` and `update` reject shadow/extra keys via `keys().hasAll(...) && keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.
6. **Bounded Payloads & Enum Guards**: Every string is bounded by `maxLength` matching `firebase-blueprint.json`; `platform`, `kategori`, and `tarikh` match exact allowlists/regex; numeric metrics (`views`, `klik`, `jualan`, `komisen`) must be non-negative and finite within realistic upper bounds.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-Tenant Account Create**: User B attempts to create `/users/userA/accounts/acc1` with `ownerId: "userA"`. -> `PERMISSION_DENIED`
2. **Owner Spoofing**: User A creates `/users/userA/accounts/acc1` with `ownerId: "userB"`. -> `PERMISSION_DENIED`
3. **Unverified Email Write**: User with `email_verified: false` attempts to create an account. -> `PERMISSION_DENIED`
4. **Invalid Account ID Poisoning**: Creating `/users/userA/accounts/bad id with spaces!` or >128 chars. -> `PERMISSION_DENIED`
5. **Shadow Field Injection (Account)**: Account payload includes extra field `isAdmin: true`. -> `PERMISSION_DENIED`
6. **Invalid Platform Enum**: Account payload sets `platform: "Instagram"`. -> `PERMISSION_DENIED`
7. **Orphaned Video Create**: Video payload references non-existent `accountId: "ghost_acc"`. -> `PERMISSION_DENIED`
8. **Invalid Category Enum**: Video payload sets `kategori: "Elektronik"`. -> `PERMISSION_DENIED`
9. **Malformed Date String**: Video payload sets `tarikh: "31-12-2026"` instead of `YYYY-MM-DD`. -> `PERMISSION_DENIED`
10. **Negative Commission Poisoning**: Video payload sets `komisen: -50`. -> `PERMISSION_DENIED`
11. **Forged Timestamp**: Video payload sets client timestamp `createdAt` != `request.time`. -> `PERMISSION_DENIED`
12. **Blanket List Scraping**: User B runs list query against `/users/userA/videos`. -> `PERMISSION_DENIED`
