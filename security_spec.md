# Security Specification — StudentSpend Firestore Rules

## 1. Data Invariants
1. Every `/users/{userId}` document is strictly private to the authenticated, email-verified user whose `request.auth.uid == userId`.
2. `uid` must match `request.auth.uid` on `create` and remain immutable on `update`.
3. `createdAt` must equal `request.time` on `create` and remain immutable on `update`.
4. `updatedAt` must equal `request.time` on both `create` and `update`.
5. No shadow/extra fields are allowed (`hasAll` + `hasOnly` on `create`; `affectedKeys().hasOnly(...)` on `update`).
6. No blanket `list` queries are permitted on `/users` to prevent PII scraping.
7. `photoUrl` (when present) must be an `https://` URL under 500 chars (never a base64 blob).
8. Document IDs must match `^[a-zA-Z0-9_\-]+$` with length `<= 128`.

## 2. Dirty Dozen Adversarial Payloads (all must return `PERMISSION_DENIED`)
1. Unauthenticated `get` on `/users/u1`.
2. Unauthenticated `create` on `/users/u1`.
3. Cross-user `get` (`uid: u2` reading `/users/u1`).
4. Collection `list` on `/users` (PII scraping attempt).
5. `create` with spoofed `uid: "other_user"` in body on `/users/u1`.
6. `create` with `email_verified: false` token claim.
7. `create` with ghost field `{ isAdmin: true }`.
8. `create` with forged client `createdAt` not equal to `request.time`.
9. `create` with oversized `name` (> 60 chars) or oversized `institution` (> 80 chars).
10. `create` with `data:image/png;base64,...` inside `photoUrl`.
11. `update` mutating immutable `uid` or `createdAt`.
12. `update` with invalid ID path variable containing whitespace/special chars (`bad$id`).
