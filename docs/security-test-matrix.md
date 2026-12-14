# Boardwise security test matrix

This document separates existing automated evidence from assurance work still required. Missing tests are assurance gaps, not proof of an exploitable vulnerability.

## Automated coverage added in this change

| Transactional governance workflows | Replica-set integration tests cover concurrent board-pack circulation, recipient/audit atomicity, concurrent resolution close and a single tally audit, and rejecting ballots after close | Requires MongoDB replica-set transactions; does not establish statutory governance compliance or secure external document storage |
| Classification-aware pagination | Viewer listing excludes restricted packs before pagination and total counting | Does not replace a full role-by-role recipient and classification test matrix |

| Control | Automated evidence | Boundary |
|---|---|---|
| Voting close deadline | Pure decision-rule tests reject early closure and missing/invalid deadlines, and allow closure at or after the deadline | No database-backed concurrent-close or full route integration test in this change |
| Ballot audit minimization | Vote-cast audit event omits the selected choice | Ballot choices remain stored in the application database; this does not provide cryptographic secrecy |

| Control | Automated evidence | Boundary |
|---|---|---|
| Authentication middleware | Anonymous requests rejected for every protected route and method across meetings/actions/audit, resolutions/votes/attendance and board-pack circulation | Does not exercise valid membership or role decisions |
| Token validation | Malformed bearer token rejected with the implemented `INVALID_TOKEN` response | Expiry, signature tampering and key rotation need broader tests |
| Workspace selection | Validly signed token without `X-Organization-Id` rejected; forged organization header without bearer token cannot authenticate | No database-backed cross-tenant isolation test in this change |
| Public HTTP surface | Liveness, stable 404, security header and registration validation tests | No live MongoDB readiness or complete CORS/body-size matrix |

## P0 — required before production

- MongoDB-backed two-organization isolation tests for meetings, agenda, actions, audit, resolutions, votes, attendance, board packs and recipient records.
- Verify an authenticated user cannot select an organization without an active membership; test suspended/revoked membership and forged/foreign organization IDs.
- Complete role matrix for each route: owner/admin/secretary manager permissions; director action/voting permissions; viewer read-only boundaries.
- Test board-pack classification across every role and recipient assignment; confirm no unassigned member can read or acknowledge a pack.
- Access-token expiry/tampering, secret rotation, refresh replay/reuse, expiry, logout revocation and concurrent refresh race tests.
- Duplicate ballot concurrency and unique-index behavior; voting-window boundary tests; quorum and approval calculations for abstentions and zero decisive votes. Vote writes increment a revision on the parent resolution in the same transaction; close updates that same document before tallying, serializing concurrent vote/close operations.
- Atomicity/compensation tests for user/organization/membership/session registration and audit-write failure behavior. Resolution vote/close, board-pack circulation and acknowledgement now group state and audit writes in MongoDB transactions.
- Threat model and privacy review for privileged board materials, director personal data and retention obligations.

## P1 — workflow and data integrity

- Meeting date range and malformed ISO timestamps; agenda meeting ownership and ordering constraints.
- Action status lifecycle/transition rules, due-date boundaries, optional meeting linkage and audit actor attribution.
- Resolution state transitions, manager-only open/close, active director-only vote, duplicate vote and cross-tenant meeting linkage.
- Attendance status validation, active member checks, upsert uniqueness and audit history.
- Board-pack storageReference URL rejection, checksum format, allowed category/classification, meeting tenant scope and recipient snapshot eligibility.
- Acknowledgement idempotency, recipient-only access, classification downgrade and behavior after membership removal.
- Pagination bounds, malformed identifiers, unique-index conflict mapping, malformed JSON and 32 KiB body limit.
- Audit redaction and retention tests; ensure tokens, passwords and privileged document content are never logged.

## P2 — operational hardening

- Secure HttpOnly/SameSite cookie sessions, CSRF controls, MFA/SSO, invitation and account recovery flows.
- Real readiness probe that verifies database availability and reports dependency state accurately.
- Rate limiting, credential-stuffing defenses, abuse monitoring and security alerting.
- External secure document service with authorization, encryption, malware scanning, retention, revocation and verified integrity checks.
- Tamper-evident/WORM audit retention, backup/restore and disaster-recovery exercises.
- Independent penetration test, dependency/container scanning and governance/privacy review.

## Validation

CI should run `npm run typecheck`, `npm test` and `npm run build` at repository root, plus `npm audit --omit=dev` where configured. Evidence applies only to the exact PR head SHA. No deployment or compliance certification is implied.


## Deleted-account session revocation coverage

- Authentication now verifies that the user account still exists after signature verification and before tenant membership authorization.
- Deleting an account invalidates existing access tokens even when a dangling active membership record remains.
- MongoDB-backed integration coverage is executed in CI using a dedicated MongoDB 8 service.
