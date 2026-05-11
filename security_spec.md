# Security Specification - Aura Outreach

## 1. Data Invariants
- **Lead Ownership**: Every lead must have an `ownerId` that matches the creator's `request.auth.uid`.
- **Status Integrity**: Leads follow a status flow. State transitions should be logical (e.g., cannot go from 'new' to 'replied' without being 'sent').
- **Message Relational Sync**: Every message must be linked to a `leadId`. The lead must exist and be owned by the user creating the message.
- **Input Sanitization**: Business names, website URLs, and message content must be within reasonable size limits (e.g., name < 200 chars, content < 5000 chars) to prevent resource exhaustion.
- **Immutability**: `createdAt` and `ownerId` are immutable after creation.

## 2. The "Dirty Dozen" Payloads
1. **The Hijacker**: Create a lead with `ownerId` set to another user's UID.
2. **The Bloat**: Update a lead's business name with a 1MB string.
3. **The Shadow Field**: Add a hidden field `isAdmin: true` to a lead document.
4. **The Status Skipper**: Create a new lead directly with status `replied`.
5. **The ID Poison**: Request a document with an ID containing 1000 'A' characters.
6. **The Orphaned Message**: Create a message for a `leadId` that doesn't exist.
7. **The Thief**: Attempt to list messages belonging to a lead owned by another user.
8. **The Time Traveler**: Update `createdAt` to a date in the past.
9. **The Impersonator**: Update a message's `content` while trying to change the `leadId` to someone else's lead.
10. **The PII Scraper**: Attempt to read the `leads` collection without a query filter (blanket read).
11. **The Anonymous Write**: Attempt to create a lead without being authenticated.
12. **The Unverified Entry**: Create a lead while having `email_verified: false` (if enforced).

## 3. Test Runner (Mock)
(Tests would verify that all above payloads return PERMISSION_DENIED)
