# Board-pack circulation and acknowledgement

## Purpose
Milestone 4 adds a tenant-scoped circulation register for meeting materials. Boardwise stores metadata and opaque storage references only; it does not upload, host, preview, scan or grant direct access to the underlying document.

## Lifecycle
A secretary, owner or admin creates a draft pack linked to a meeting in the active organization. The pack includes a title, summary, category, classification, opaque storage reference and optional SHA-256 checksum. Circulation snapshots the eligible active organization members into per-recipient acknowledgement records. Recipients can acknowledge receipt once. Every create, circulation and acknowledgement action emits an organization-scoped audit event.

## Classification
- internal: all active workspace roles, including viewer.
- confidential: owner, admin, secretary and director.
- restricted: owner, admin, secretary and director.

A recipient can read only a circulated pack explicitly assigned to their membership identity. The API derives organization scope from the authenticated membership. Manager-only actions include creating, circulating and inspecting recipient acknowledgement status.

## API
- GET /api/v1/board-packs?page=&limit= — packs assigned to the current member.
- POST /api/v1/board-packs — create a draft metadata record.
- POST /api/v1/board-packs/:id/circulate — snapshot eligible active recipients.
- GET /api/v1/board-packs/:id — read an assigned circulated pack.
- POST /api/v1/board-packs/:id/acknowledge — record one-time receipt acknowledgement.
- GET /api/v1/board-packs/:id/recipients — manager-only acknowledgement register.

Create payload uses meetingId, title, optional summary, category, classification, storageReference and optional checksumSha256. Storage references accept only opaque alphanumeric, slash, underscore and hyphen keys; arbitrary URLs are rejected.

## Security and limitations
This feature is a circulation and receipt register, not a secure document repository. It does not verify the external storage provider's access controls, encryption, retention, malware scanning, availability or document integrity. A checksum is recorded metadata and is not independently verified. The recipient snapshot is taken at circulation time; later membership changes do not silently rewrite the historical distribution list. A production implementation should integrate a separately secured document service and perform a threat model and authorization review. Use synthetic information only; do not circulate privileged board packs or market-sensitive information through this prototype.
