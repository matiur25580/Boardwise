# Boardwise API reference — Milestone 4

Base URL: `/api/v1`. Requests and responses use JSON unless noted. The API is an application prototype; this reference documents implemented routes, not roadmap items.

## Request authentication and workspace selection

1. Register or log in through the public authentication routes. The response contains a 15-minute access token and an opaque refresh token.
2. Send `Authorization: Bearer <accessToken>` on every protected request.
3. Send `X-Organization-Id: <organizationId>` to select a workspace. The API verifies that the authenticated user has an active membership in that organization and derives the role from that membership. The header alone never grants access.
4. Roles: `owner`, `admin`, `secretary`, `director`, `viewer`.

Access tokens are HMAC-SHA256 signed and expire after 15 minutes. Refresh tokens are random opaque values; only SHA-256 hashes are stored and sessions expire after 30 days. Refresh rotates the old session. Passwords use scrypt with unique random salts. Set a unique `ACCESS_TOKEN_SECRET` (at least 32 characters) via environment configuration; never commit it.

## Health and platform

| Method | Path | Access | Behavior |
|---|---|---|---|
| GET | `/health/live` | Public | Process liveness |
| GET | `/health/ready` | Public | Static API readiness response; not a live MongoDB probe |
| GET | `/platform` | Public | API name, version and implemented capability identifiers |

The server process connects to MongoDB before listening. The readiness endpoint currently returns a static dependency note and should not be treated as an independent database health check.

## Identity

| Method | Path | Access | Request / response |
|---|---|---|---|
| POST | `/auth/register` | Public | Body: `organizationName`, `displayName`, `email`, `password` (12–128 chars). Creates user, organization, owner membership and session; returns tokens, user and organization |
| POST | `/auth/login` | Public | Body: `email`, `password`. Returns tokens, user and active organizations |
| POST | `/auth/refresh` | Public | Body: `refreshToken`. Revokes old session and issues new access/refresh tokens |
| POST | `/auth/logout` | Public | Body: `refreshToken`; revokes matching active session; returns 204 |
| All protected routes | — | Bearer + workspace | Requires valid bearer token and active membership for `X-Organization-Id` |

Registration provisioning spans multiple writes with compensating cleanup; it is not a MongoDB transaction. There is no invitation, password reset or MFA/SSO route.

## Meetings, agenda, actions and audit

| Method | Path | Roles | Contract |
|---|---|---|---|
| GET | `/meetings?page=1&limit=20` | Any active member | Tenant-scoped meetings, ordered by start time; page default 1, limit default 20/max 50 |
| POST | `/meetings` | owner, admin, secretary | Body: title (3–180), optional description/location, ISO `startsAt` and `endsAt`; end must follow start |
| POST | `/meetings/:meetingId/agenda` | owner, admin, secretary | Body: title (2–180), optional description, non-negative integer position; meeting must belong to selected workspace |
| GET | `/actions?page=1&limit=20` | Any active member | Tenant-scoped action register, newest first; max limit 50 |
| POST | `/actions` | owner, admin, secretary, director | Body: title, optional description, ISO `dueAt`, optional same-workspace `meetingId` |
| PATCH | `/actions/:id/status` | owner, admin, secretary, director | Body: status in `open`, `in_progress`, `blocked`, `completed` |
| GET | `/audit?page=1&limit=25` | owner, admin, secretary | Tenant-scoped audit events; max limit 100 |

Meeting creation and agenda/action writes emit audit events. Action status is validated against the enum but the current route does not enforce a transition graph.

## Resolutions, director voting and attendance

| Method | Path | Roles | Contract |
|---|---|---|---|
| GET | `/resolutions?page=1&limit=20&status=` | Any active member | Tenant-scoped resolutions, newest first; max limit 50 |
| POST | `/resolutions` | owner, admin, secretary | Body: same-workspace `meetingId`, title, optional description, `requiredQuorumPct` and `requiredApprovalPct` (1–100, default 50) |
| POST | `/resolutions/:id/open` | owner, admin, secretary | Body: future ISO `closesAt`; only a draft resolution can be opened |
| POST | `/resolutions/:id/votes` | Active director only | Body: `choice` = for/against/abstain; resolution must be open and within voting window |
| POST | `/resolutions/:id/close` | owner, admin, secretary | Closes an open resolution only after its published voting deadline; returns tally plus outcome: approved/rejected/no_quorum |
| GET | `/meetings/:meetingId/attendance` | Any active member | Returns attendance records for a same-workspace meeting |
| PUT | `/meetings/:meetingId/attendance/:userId` | owner, admin, secretary | Body: status = invited/present/absent/excused/remote; target must be an active same-workspace member |

Quorum is calculated against active director memberships at close time, using the configured percentage and ceiling. Approval percentage uses decisive votes (for + against); abstentions count toward quorum but not the approval denominator. A unique organization/resolution/voter index prevents duplicate votes. These application calculations are not statutory quorum certification, independent scrutineering or legal compliance.

## Board-pack circulation and acknowledgement

| Method | Path | Roles | Contract |
|---|---|---|---|
| GET | `/board-packs?page=1&limit=20` | Assigned recipients | Lists circulated packs assigned to current member; max limit 50 |
| POST | `/board-packs` | owner, admin, secretary | Creates draft metadata linked to same-workspace meeting; body: title, summary?, category, classification, opaque `storageReference`, optional SHA-256 checksum |
| POST | `/board-packs/:id/circulate` | owner, admin, secretary | Circulates a draft and snapshots eligible active recipients |
| GET | `/board-packs/:id` | Assigned eligible recipient | Reads circulated pack metadata and own recipient record |
| POST | `/board-packs/:id/acknowledge` | Assigned eligible recipient | Records one-time receipt acknowledgement |
| GET | `/board-packs/:id/recipients` | owner, admin, secretary | Reads recipient acknowledgement register |

Categories: agenda, minutes, finance, strategy, risk, legal, other. Classifications: internal, confidential, restricted. Internal recipients include all active roles; confidential includes owner/admin/secretary/director; restricted includes owner/admin/secretary. Pack reads additionally require an explicit recipient record and compatible role.

The API stores metadata and opaque storage keys only. It does not upload, host, preview, scan or grant access to document bytes. Optional SHA-256 is recorded but not independently verified. Acknowledgement means receipt recorded, not that the recipient reviewed or approved the contents.

## Response and error conventions

- Collection routes generally return `{ items, page, limit, total }`; resource routes use named fields such as `meeting`, `item`, `resolution` or `vote`.
- Validation errors return 422 with `error.code = VALIDATION_ERROR`; common access errors are 401 (`UNAUTHENTICATED` / `INVALID_TOKEN`), 400 (`ORGANIZATION_REQUIRED`), and 403 (`FORBIDDEN`).
- Resource-not-found responses use 404; unique-index conflicts are normalized to 409; unexpected failures return a generic 500 response.
- Helmet is enabled, CORS is restricted to configured origin, JSON bodies are limited to 32 KiB and the Express identification header is disabled.

## Important non-goals

No board-pack file upload or secure document repository, storage-provider authorization verification, malware scanning, payment or external integrations, notifications, e-signatures, cryptographically secret ballots, proxy/weighted voting, statutory legal rules, immutable audit storage, rate limiting, MFA/SSO, invitations, password recovery, retention automation or data-subject workflow is implemented. Browser tokens are prototype behavior; production should use reviewed Secure/HttpOnly/SameSite cookie sessions with CSRF defenses. Use synthetic data only; never enter privileged, market-sensitive or real director personal information.
