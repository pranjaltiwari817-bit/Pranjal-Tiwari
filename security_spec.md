# Security Specification: Ayodhya GTA Private Analytics & Download Tracking

## 1. Data Invariants
1. **Zero Public Read/List on Analytics**: No unauthenticated or non-owner user may `get`, `list`, `update`, or `delete` documents in `/admins`, `/player_sessions`, or `/download_events`.
2. **Verified Owner Only (`isAdmin()`)**: Owner privileges require `request.auth != null && request.auth.token.email_verified == true` AND either `request.auth.token.email == 'pranjaltiwari817@gmail.com'` or an existing `/admins/{request.auth.uid}` document. Unverified emails are always rejected.
3. **Strict Path-to-Data Binding**: Document ID `{sessionId}` must equal `request.resource.data.sessionId`; `{downloadId}` must equal `request.resource.data.downloadId`; `{uid}` must equal `request.resource.data.uid`.
4. **Zero Shadow Fields**: `keys().hasAll(...)` and `keys().hasOnly(...)` strictly whitelist exact schema keys on every collection create/update.
5. **Temporal Integrity**: `createdAt` must strictly equal `request.time` on creation and cannot be backdated or altered on update.
6. **Mandatory String & Enum Bounds**: Every string validates `.size()` and regex `pattern`; enum fields (`deviceType`, `platform`, `role`) validate against closed allowlists.
7. **Server-Receipt Guard on Downloads**: Every `/download_events/{downloadId}` document must carry a cryptographically formatted `serverReceipt` matching `^[a-f0-9]{16}\.[0-9]{10,14}\.[a-f0-9]{64}$` (verified by HMAC on Express `/api/admin/*`) and cannot be forged as an unverified game visit.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Analytics Read**: Anonymous request `getDocs(collection(db, 'player_sessions'))` -> Must return `PERMISSION_DENIED`.
2. **Non-Owner Signed-In List**: Google user `attacker@gmail.com` (`email_verified: true`) tries `list` on `/download_events` -> Must return `PERMISSION_DENIED`.
3. **Unverified Owner Email Spoof**: Token with `email: 'pranjaltiwari817@gmail.com'` and `email_verified: false` tries `list` on `/player_sessions` -> Must return `PERMISSION_DENIED`.
4. **Self-Assigned Admin Escalation**: Regular user writes `/admins/{theirUid}` with `{ uid, email, role: 'owner', createdAt: serverTimestamp() }` -> Must return `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection on Session**: Player writes `/player_sessions/sess_12345678` with valid fields PLUS `isAdmin: true` -> Must return `PERMISSION_DENIED`.
6. **ID Poisoning (Oversized / Invalid Characters)**: Player writes `/player_sessions/../../admins/evil` or 300-char ID -> Must return `PERMISSION_DENIED`.
7. **Timestamp Forgery (Backdating)**: Player writes `/player_sessions/sess_12345678` with `createdAt: Timestamp.fromMillis(1000000)` instead of `request.time` -> Must return `PERMISSION_DENIED`.
8. **Fake Download Event Without Valid Server Receipt**: Attacker writes `/download_events/dl_12345678` with `serverReceipt: "fake"` -> Must return `PERMISSION_DENIED`.
9. **Path-ID Mismatch Spoofing**: Player writes `/player_sessions/sess_aaaaaaaa` with `sessionId: "sess_bbbbbbbb"` -> Must return `PERMISSION_DENIED`.
10. **PII / Resource Exhaustion String Overflow**: Player writes `/player_sessions/sess_12345678` with a 5000-char `utmCampaign` -> Must return `PERMISSION_DENIED`.
11. **Session Tampering / Update by Non-Admin**: Player attempts `updateDoc` on existing `/player_sessions/sess_12345678` to flip `isReturning: false` -> Must return `PERMISSION_DENIED`.
12. **Analytics Deletion by Non-Admin**: Non-admin attempts `deleteDoc` on `/download_events/dl_12345678` -> Must return `PERMISSION_DENIED`.
