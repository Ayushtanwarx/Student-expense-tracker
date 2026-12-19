# Security Specification — StudentSpend Firestore Rules

## 1. Data Invariants
1. Every document under `/users/{userId}` (profile, settings, expenses, incomes, recurring, splits) is strictly private to the authenticated, email-verified user whose `request.auth.uid == userId`.
2. `uid` must match `request.auth.uid` on `create` and remain immutable on `update`.
3. On `/users/{userId}` and `/users/{userId}/settings/{docId}`, `createdAt` must equal `request.time` on `create` and remain immutable on `update`.
4. `updatedAt` must equal `request.time` on both `create` and `update` across all documents.
5. No shadow/extra fields are allowed (`hasAll` + `hasOnly` on `create`/`update`; `affectedKeys().hasOnly(...)` on `update`).
6. No blanket `list` queries are permitted on `/users` to prevent PII scraping. Subcollection `list` queries (`expenses`, `incomes`, `recurring`, `splits`) are strictly owner-only (`request.auth.uid == userId`) and bounded by client `limit(500)`.
7. `photoUrl` (when present) must be an `https://` URL under 500 chars (never a base64 blob).
8. Numeric amounts must be bounded (`>= 0 && <= 100000000`), enums (`currencyCode`, `paymentMethod`, `frequency`) strictly checked, and dates matched against `^\d{4}-\d{2}-\d{2}$`.
9. All document IDs must match `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
10. `/users/{userId}/settings/{docId}` only permits `docId == 'workspace'`.

## 2. Dirty Dozen Adversarial Payloads (all must return `PERMISSION_DENIED`)
1. Unauthenticated `get` on `/users/u1` or `list` on `/users/u1/expenses`.
2. Unauthenticated `create` on `/users/u1/expenses/e1`.
3. Cross-user `get` or `list` (`uid: u2` reading `/users/u1` or `/users/u1/expenses`).
4. Collection `list` on `/users` (PII scraping attempt).
5. `create` with spoofed `uid: "other_user"` in body on `/users/u1/expenses/e1`.
6. `create` with `email_verified: false` token claim.
7. `create` with ghost field `{ isAdmin: true }` in profile, settings, or expense.
8. `create` with forged client `createdAt`/`updatedAt` not equal to `request.time`.
9. `create` with oversized `name` (> 60), `note` (> 300), or `categoriesJson` (> 32000).
10. `create` with negative `amount` (`-50`) or invalid `paymentMethod` (`"Crypto"`).
11. `update` mutating immutable `uid` or `createdAt`.
12. `create` on `/users/u1/settings/other_doc` (only `workspace` allowed) or invalid path ID (`bad$id`).
