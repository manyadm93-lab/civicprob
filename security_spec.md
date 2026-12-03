# Rural Civic Connect — Security Specification

## 1. Data Invariants

1. **Identity Integrity**: Citizens can only create user profiles, complaints, and feedback with `citizenId == request.auth.uid` (and `userId == request.auth.uid` for notifications).
2. **PII Isolation**: Citizen `email` and `mobile` numbers are isolated inside `/users/{userId}/private/contact` and `/complaints/{complaintId}/private/contact`, readable strictly by the owning citizen or an administrator.
3. **Workflow & Role Enforcement**: Citizens create complaints strictly in `status == "Reported"` with `isDemo == false`. Only administrators can assign departments, change status, add authority remarks/resolution details, or delete complaints.
4. **Feedback Gate**: Feedback on `/feedback/{complaintId}` can only be created by the citizen who owns the referenced complaint AND only after `/complaints/{complaintId}` reaches `status == "Resolved"`.
5. **Server Timestamps & Immortality**: `createdAt` and `updatedAt` are strictly validated against `request.time`; `createdAt`, `complaintId`, `citizenId`, and `isDemo` are immutable on update.
6. **Zero Blanket List Queries**: All `list` operations validate `resource.data` against `request.auth.uid`, `isDemo == true`, or `isAdmin()`.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)

1. **Identity Spoofing on Complaint Create**: Authenticated citizen `userA` submits `citizenId: "userB"`.
2. **State Shortcutting on Complaint Create**: Authenticated citizen creates a complaint with `status: "Resolved"` instead of `"Reported"`.
3. **Demo Impersonation**: Citizen attempts to create a complaint with `isDemo: true`.
4. **Privilege Escalation**: Citizen attempts to write their own UID into `/admins/{userA}`.
5. **Shadow Field Injection**: Citizen adds an extra `"isAdminApproved": true` field on `/complaints/{id}` or `/users/{uid}`.
6. **Resource Poisoning (Oversized ID)**: Request targets `/complaints/<1500-char-string>` or invalid characters in document ID.
7. **Resource Poisoning (Oversized String)**: Citizen submits a 10,000-character `description` exceeding `1500` chars.
8. **Client Timestamp Forgery**: Citizen sends a backdated `createdAt` instead of `request.time`.
9. **Unauthorized PII Read**: Citizen `userA` attempts `get` on `/users/userB/private/contact` or `/complaints/RCC-2026-2001/private/contact`.
10. **Premature Feedback**: Citizen attempts to create `/feedback/RCC-2026-2001` while complaint status is `"In Progress"`.
11. **Citizen Tampering with Authority Remarks**: Citizen attempts to `update` `/complaints/RCC-2026-2001` to change `status` or `authorityRemarks`.
12. **Blanket Unauthenticated List**: Unauthenticated client attempts `list` on `/users` or `/notifications`.
