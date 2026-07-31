# Security Specification & Threat Model for Orvix

## Data Invariants
1. **User Isolation**: Every resource document (`users`, `social_accounts`, `posts`, `scheduled_posts`, `drafts`, `media`, `analytics`, `notifications`, `settings`, `subscriptions`) must belong to an authenticated user (`userId == request.auth.uid` or `doc ID == request.auth.uid`).
2. **Immutable Ownership**: The `userId` / `uid` field cannot be modified or forged during updates (`incoming().userId == existing().userId`).
3. **No Unauthenticated Access**: Unauthenticated users (`request.auth == null`) are strictly denied read/write access to all collections.
4. **No Cross-User Access**: Users cannot read or write another user's documents.
5. **Role Escalation Protection**: Standard users cannot modify sensitive account fields such as `role` or `plan` without admin privileges or system transactions.

## Dirty Dozen Security Payloads
1. **Spoofed User ID Write**: Attempt to write to `/posts/p123` setting `userId: "other_user_uid"`.
2. **Unauthenticated Read**: Attempt to read `/users/user123` without auth token.
3. **Cross-User Account Tampering**: User A attempts to update User B's `/social_accounts/acc456`.
4. **Role Escalation Attack**: User A attempts to update `/users/userA` setting `role: "admin"`.
5. **Ghost Field Injection**: Write post with extra unvalidated field `__isSuperAdmin: true`.
6. **Negative Followers Count Injection**: Update `/social_accounts/acc123` with `followersCount: -999999`.
7. **Cross-User Draft Exfiltration**: User B queries `/drafts` without filtering `userId == userB`.
8. **Subcollection Bypassing**: Attempt to write to `/users/userB/private/settings` as user A.
9. **Timestamp Spoofing**: Inject client time in `createdAt` to bypass temporal ordering.
10. **Corrupted Media Asset Injection**: Write media document without required `fileUrl`.
11. **Malicious Notification Injection**: User A creates a fake notification in User B's `/notifications` path.
12. **Subscription State Forgery**: User A updates `/subscriptions/sub123` setting `status: "active_enterprise"`.

All 12 attacks must fail with `PERMISSION_DENIED`.
