# Boardwise

Corporate board governance operations workspace for coordinating board meetings, agendas, materials, decisions, director responsibilities and action follow-through.

## Milestone 1 — Enterprise foundation
React 19 + TypeScript + Vite frontend, Express 5 + TypeScript API, MongoDB/Mongoose, validated configuration, structured logging, baseline security, tests, Docker and CI.

## Milestone 2 — Identity & board operations
- Organization registration and login; scrypt password hashing with unique salts.
- 15-minute HMAC-SHA256 access tokens and opaque refresh sessions stored as SHA-256 hashes, with rotation and revocation.
- Organization membership and server-derived tenant context; client organization IDs are checked against active membership.
- Roles: owner, admin, secretary, director and viewer.
- Tenant-scoped meetings, agenda items, action register and audit events.
- Role-gated writes, pagination, request validation and stable errors.

## Milestone 3 — Resolutions, director voting & attendance
- Draft/open/closed resolution lifecycle linked to tenant-scoped meetings.
- Configurable quorum and approval thresholds with deterministic tally outcomes.
- Only active director members may cast one immutable vote per resolution.
- Voting window enforcement and unique compound vote index.
- Meeting attendance records for active organization members with manager-only recording.
- Tenant-scoped audit events for resolution, vote and attendance actions.

## Local setup
Copy .env.example to .env, set a unique ACCESS_TOKEN_SECRET of at least 32 characters, run npm install, start MongoDB, then npm run dev and npm run dev:web. The API listens on port 4000.

## Security and scope boundaries
Prototype access and refresh tokens are returned to the browser; a production deployment should use Secure, HttpOnly, SameSite cookies with CSRF defenses. No rate limiting, MFA, SSO, password recovery or invitation flow is included. Organization provisioning is multi-document and uses compensating cleanup, not a database transaction. Audit events are append-oriented by application convention, not tamper-proof. Voting is not cryptographically secret and does not implement proxy voting, weighted shares, statutory rules, legal quorum certification or electronic signatures. Attendance does not determine statutory quorum. Meeting attachments are not uploaded or stored. Use synthetic data only; do not enter privileged board packs, market-sensitive information or director PII into this prototype. See [Governance decisions](docs/GOVERNANCE-DECISIONS.md).

## Milestone 4 — Board-pack circulation & acknowledgement
- Tenant-scoped board-pack metadata linked to meetings, with internal/confidential/restricted classifications.
- Opaque storage references and optional SHA-256 metadata; no document upload or hosting.
- Circulation snapshots eligible active workspace members into recipient records.
- Assigned recipients can acknowledge receipt once; managers can inspect acknowledgement status.
- Every create, circulation and acknowledgement action emits an organization-scoped audit event.
- Restricted packs are limited to owner/admin/secretary; confidential packs also include directors; internal packs include all active members.
