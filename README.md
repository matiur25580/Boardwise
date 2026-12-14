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
Prototype access and refresh tokens are returned to the browser; a production deployment should use Secure, HttpOnly, SameSite cookies with CSRF defenses. No rate limiting, MFA, SSO, password recovery or invitation flow is included. Organization provisioning is multi-document and uses compensating cleanup, not a database transaction. Audit events are append-oriented by application convention, not tamper-proof. Resolution vote/close, board-pack circulation and acknowledgement use MongoDB transactions and require a replica set or sharded cluster. Voting is not cryptographically secret and does not implement proxy voting, weighted shares, statutory rules, legal quorum certification or electronic signatures. Attendance does not determine statutory quorum. Meeting attachments are not uploaded or stored. Use synthetic data only; do not enter privileged board packs, market-sensitive information or director PII into this prototype. See [API reference](docs/API.md), [Governance decisions](docs/GOVERNANCE-DECISIONS.md), [board-pack circulation](docs/BOARD-PACK-CIRCULATION.md), [security notes](docs/SECURITY.md) and [security test matrix](docs/security-test-matrix.md).

## Milestone 4 — Board-pack circulation & acknowledgement
- Tenant-scoped board-pack metadata linked to meetings, with internal/confidential/restricted classifications.
- Opaque storage references and optional SHA-256 metadata; no document upload or hosting.
- Circulation snapshots eligible active workspace members into recipient records.
- Assigned recipients can acknowledge receipt once; managers can inspect acknowledgement status.
- Every create, circulation and acknowledgement action emits an organization-scoped audit event.
- Restricted packs are limited to owner/admin/secretary; confidential packs also include directors; internal packs include all active members.


---

## Enterprise project guide

### Product positioning
Corporate secretariat and governance teams coordinate boards, committees, agendas, board packs, decisions, actions, declarations and governance records.

### Capability map
- Board governance command center
- Board and committee directory
- Meeting calendar and agendas
- Board pack preparation
- Resolution and decision register
- Action item follow-up
- Conflict of interest declarations
- Policy and charter library
- Director onboarding workspace
- Governance risk register
- Board effectiveness review
- Minutes and audit archive

### Architecture and engineering approach
Build on the repository's existing React, TypeScript, Express and MongoDB/Mongoose foundation. Keep domain rules and authorization in the API, validate untrusted input at boundaries, and preserve tenant scope and auditable workflow decisions where implemented.

### Security and operational guidance
- Keep production secrets outside source control; use managed secret injection and HTTPS.
- Apply least privilege, bounded pagination, validated lifecycle transitions and server-side authorization.
- Treat the frontend as a user-experience layer, not a security boundary.
- The feature and integration boundaries documented in the milestone notes remain authoritative.

### Quality gates
Run the repository's documented typecheck, test, lint/format and build commands before release. Verify CI against the exact commit being reviewed.

### Industry-aligned roadmap candidates
Potential future investments include SSO/MFA, lifecycle-based provisioning, event-driven integrations with retry/idempotency contracts, richer observability and service objectives, accessibility verification, retention controls, recovery exercises and threat-model review. These are candidates, not claims of delivered functionality.

## Illustrative dashboard gallery
The 12 dashboard concepts below are arranged in a **single vertical column**. All records, counts and chart values are fictional sample data. These are illustrative mockups, not captured product screenshots, live metrics or proof that every pictured workflow is implemented.

![Boardwise — 12 illustrative dashboard concepts](docs/assets/dashboard-gallery.svg)

1. **Board governance command center** — A concept view showing the workflow context, operational signals and review priorities for board governance command center.
2. **Board and committee directory** — A concept view showing the workflow context, operational signals and review priorities for board and committee directory.
3. **Meeting calendar and agendas** — A concept view showing the workflow context, operational signals and review priorities for meeting calendar and agendas.
4. **Board pack preparation** — A concept view showing the workflow context, operational signals and review priorities for board pack preparation.
5. **Resolution and decision register** — A concept view showing the workflow context, operational signals and review priorities for resolution and decision register.
6. **Action item follow-up** — A concept view showing the workflow context, operational signals and review priorities for action item follow-up.
7. **Conflict of interest declarations** — A concept view showing the workflow context, operational signals and review priorities for conflict of interest declarations.
8. **Policy and charter library** — A concept view showing the workflow context, operational signals and review priorities for policy and charter library.
9. **Director onboarding workspace** — A concept view showing the workflow context, operational signals and review priorities for director onboarding workspace.
10. **Governance risk register** — A concept view showing the workflow context, operational signals and review priorities for governance risk register.
11. **Board effectiveness review** — A concept view showing the workflow context, operational signals and review priorities for board effectiveness review.
12. **Minutes and audit archive** — A concept view showing the workflow context, operational signals and review priorities for minutes and audit archive.
