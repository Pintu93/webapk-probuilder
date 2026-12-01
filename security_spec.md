# Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Owner Isolation (PII & Progression)**: `/users/{userId}` can only be read, created, or updated by the verified authenticated user whose `request.auth.uid == userId`. No blanket `isSignedIn()` reads or lists are permitted.
2. **Master Gate Parent Binding**: A chronicle document at `/users/{userId}/chronicles/{chronicleId}` can only be created or accessed if the parent `/users/{userId}` document exists and belongs to `request.auth.uid == userId`.
3. **Strict Schema & Volumetric Limits**: All strings enforce explicit `.size()` bounds matching `firebase-blueprint.json`, enums are strictly allowlisted, and shadow/ghost keys are rejected via `hasAll` + `hasOnly` on create and `affectedKeys().hasOnly()` on update.
4. **Temporal Integrity & Immutability**: `createdAt` must equal `request.time` on create and remain immutable on update. `updatedAt` must equal `request.time` on create and update. `uid` is immutable after create.
5. **Verified Identity**: All writes require `request.auth != null && request.auth.token.email_verified == true`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Read**: Read `/users/alice` with `auth == null`.
2. **Cross-User PII Read**: Read `/users/alice` while authenticated as `bob`.
3. **Identity Spoofing on Create**: Create `/users/alice` with `{ uid: "bob", ... }` while authenticated as `alice`.
4. **Shadow/Ghost Field Injection on Create**: Create `/users/alice` with extra `{ isAdmin: true }`.
5. **Shadow/Ghost Field Injection on Update**: Update `/users/alice` adding `{ role: "superadmin" }`.
6. **ID Poisoning**: Create `/users/alice/chronicles/${'x'.repeat(200)}` (exceeds 128 chars or invalid regex).
7. **Unverified Email Write**: Create `/users/alice` with `email_verified: false`.
8. **Invalid Enum Value Poisoning**: Update `/users/alice` setting `selectedHero: "god_mode_hacker"`.
9. **Client Timestamp Forgery**: Create `/users/alice` with `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()`.
10. **Immortal Field Mutation**: Update `/users/alice` attempting to alter `createdAt` or `uid`.
11. **Orphaned Subcollection Write**: Create `/users/alice/chronicles/c1` before `/users/alice` exists.
12. **Resource Exhaustion Payload**: Create `/users/alice/chronicles/c1` with `body` length > 2000 characters.
