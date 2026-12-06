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
- Governance API endpoints under /api/v1.

## Local setup
Copy .env.example to .env, set a unique ACCESS_TOKEN_SECRET of at least 32 characters, run npm install, start MongoDB, then npm run dev and npm run dev:web. The API listens on port 4000.

## Security and scope boundaries
Prototype access and refresh tokens are returned to the browser; a production deployment should use Secure, HttpOnly, SameSite cookies with CSRF defenses. No rate limiting, MFA, SSO, password recovery or invitation flow is included. Organization provisioning is multi-document and uses compensating cleanup, not a database transaction. Audit events are append-oriented by application convention, not tamper-proof. Meeting attachments are not uploaded or stored. No electronic signature, legal compliance certification, voting quorum engine, board portal certification or external calendar/identity integration is claimed. Use synthetic data only; do not enter privileged board packs, market-sensitive information or director PII into this prototype.
