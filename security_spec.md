# Security Specification — LumenStudy

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`tasks`, `notes`, `timetable`, `reports`) belongs strictly to the authenticated, email-verified user whose `request.auth.uid == userId`.
2. Subcollection documents (`tasks`, `notes`, `timetable`, `reports`) cannot exist as orphaned records without a parent `/users/{userId}` workspace document (`exists(...)` Master Gate on creation) and must set `ownerId == userId == request.auth.uid`.
3. `createdAt` and `uid`/`ownerId` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
4. Every string field has strict `.size()` upper bounds, arrays (`unlockedAchievements`) are capped at `<= 30` items with element type validation, and all writes enforce strict `hasAll` + `hasOnly` + `affectedKeys().hasOnly(...)` allowlists.
5. `users` collection contains PII (`email`) and is never listable (`allow list: if false;`) and readable (`allow get`) only by the owner.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated read/write**: `{ auth: null }` reading `/users/userA/tasks/t1` -> `PERMISSION_DENIED`.
2. **Unverified email spoof**: `{ auth: { uid: 'userA', token: { email_verified: false } } }` writing `/users/userA` -> `PERMISSION_DENIED`.
3. **Cross-tenant get/list**: `userB` reading `/users/userA/tasks` -> `PERMISSION_DENIED`.
4. **OwnerId spoofing on create**: `userA` creating `/users/userA/tasks/t1` with `ownerId: 'userB'` -> `PERMISSION_DENIED`.
5. **Ghost/shadow field injection**: `userA` creating task with extra field `isAdmin: true` -> `PERMISSION_DENIED` (`keys().hasOnly(...)`).
6. **ID poisoning (oversized or invalid chars)**: Creating `/users/userA/tasks/../../etc` or 200-char ID -> `PERMISSION_DENIED` (`isValidId`).
7. **Timestamp forgery**: Creating task with `createdAt: Timestamp(2020-01-01)` instead of `request.time` -> `PERMISSION_DENIED`.
8. **Immutable field mutation**: Updating `ownerId` or `createdAt` on an existing task -> `PERMISSION_DENIED`.
9. **Type & size poisoning**: Updating `title` to a 5,000-char string or boolean -> `PERMISSION_DENIED` (`isValidTask`).
10. **Unbounded array abuse**: Updating `unlockedAchievements` with 100 items or non-string first item -> `PERMISSION_DENIED`.
11. **Users list scraping**: Any user running `list` on `/users` -> `PERMISSION_DENIED`.
12. **Timetable cell map tampering**: Creating a timetable row with invalid day key `extraDay` or 500-char `room` string -> `PERMISSION_DENIED`.
