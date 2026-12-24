# Presskit Security Specification

## Data Invariants
1. Every document in `/users/{userId}` belongs strictly to `userId == request.auth.uid` and contains PII (`email`); no other user may read, list, or write it.
2. Every document in `/creations/{creationId}`, `/purchases/{purchaseId}`, and `/brandKits/{kitId}` must have `ownerId == request.auth.uid` on create and keep `ownerId` and `createdAt` immutable forever.
3. No `list` query may succeed without evaluating `resource.data.ownerId == request.auth.uid`.
4. All writes require `request.auth != null && request.auth.token.email_verified == true`.
5. All timestamps (`createdAt`, `updatedAt`) must equal `request.time`.
6. `/purchases/{purchaseId}` documents are append-only receipts (updates and deletes are denied).
7. Every document ID variable passes `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, `size <= 128`).
8. Production billing note: moving `plan` updates and `purchases` creation behind a verified payment webhook is recommended before accepting real payments.

## Dirty Dozen Adversarial Payloads
1. **Identity Spoofing (Creation)**: Create `/creations/c1` with `ownerId: "victimUid"` while signed in as `attackerUid`. Expected: `PERMISSION_DENIED`.
2. **PII Blanket Read (Users)**: Read `/users/victimUid` while signed in as `attackerUid`. Expected: `PERMISSION_DENIED`.
3. **Unscoped List Query (Creations)**: List `/creations` without `where('ownerId', '==', uid)`. Expected: `PERMISSION_DENIED`.
4. **Shadow Field Injection (Users)**: Update `/users/myUid` including `{ isAdmin: true }`. Expected: `PERMISSION_DENIED`.
5. **Unverified Email Write**: Create `/creations/c2` with `request.auth.token.email_verified == false`. Expected: `PERMISSION_DENIED`.
6. **Client Timestamp Forgery**: Create `/creations/c3` with `createdAt: "2020-01-01T00:00:00Z"` instead of server timestamp. Expected: `PERMISSION_DENIED`.
7. **Immutable Field Tampering**: Update `/creations/c1` changing `ownerId` or `createdAt`. Expected: `PERMISSION_DENIED`.
8. **Receipt Erasure (Purchases)**: Delete or update `/purchases/p1`. Expected: `PERMISSION_DENIED`.
9. **ID Poisoning**: Create `/creations/` with a 500-character ID or invalid characters (`../bad`). Expected: `PERMISSION_DENIED`.
10. **Payload Size Exhaustion**: Create `/creations/c4` with a 50,000-character `bodyText`. Expected: `PERMISSION_DENIED`.
11. **Invalid Enum Injection (Plan)**: Update `/users/myUid` with `plan: "enterprise_free"`. Expected: `PERMISSION_DENIED`.
12. **Array Type Poisoning (Tags)**: Create `/creations/c5` with `tags: [12345]` or `tags.size() > 10`. Expected: `PERMISSION_DENIED`.
