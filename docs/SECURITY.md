# Security notes

- Never commit secrets. Use environment variables and start from .env.example.
- Logs redact authorization, cookies, password, token, secret and email fields.
- JSON request bodies are limited to 32 KiB.
- CORS is restricted to the configured origin; credentials are enabled for a future cookie session design.
- Helmet headers are enabled and the Express identification header is disabled.
- This foundation does not claim authentication, tenant isolation, role enforcement, secure file storage, rate limiting, MFA, SSO or immutable audit history.
- Do not use real board packs, director personal information, legal advice, market-sensitive or privileged material in this preview.
- Production requires threat modelling, secrets management, scanning, backup/restore testing, access-control testing and independent security review.

## Milestone 3 decision controls
- Resolution and attendance endpoints require a valid access token and active membership-derived organization context.
- Resolution creation/open/close and attendance recording require owner, admin or secretary roles; ballots require an active director membership.
- A unique organization/resolution/voter index prevents duplicate ballots. Votes are immutable through the API.
- Resolution and attendance changes emit organization-scoped audit events.
- Voting outcomes use configured percentages and deterministic application rules; this is not statutory quorum certification or legal compliance.
- Vote-cast audit events record the voter and resolution but omit the selected choice. Ballot choices remain in the application database for tallying and may be accessible to database operators; this is not cryptographic ballot secrecy or independent scrutineering.
- Managers cannot close a resolution before its published voting deadline; the close operation fails closed if the deadline is absent or invalid.

## Milestone 4 board-pack controls
- Creating, circulating and viewing recipient acknowledgement registers requires owner/admin/secretary.
- Recipient access requires an active tenant membership, a circulated pack, an explicit recipient row and a role compatible with the classification.
- Classification policy: internal includes all active roles; confidential includes owner/admin/secretary/director; restricted includes owner/admin/secretary.
- Storage references are opaque keys, not URLs; no file bytes are accepted or served by the API.
- SHA-256 is optional recorded metadata only; the API does not fetch the object or verify its digest.
- Receipt acknowledgements and circulation events are written to the application audit stream, which is not tamper-proof.


## API security assurance

See [security test matrix](security-test-matrix.md) for automated route-level evidence and prioritized P0/P1/P2 gaps.


## Transactional governance workflow hardening
- Resolution votes increment a revision on the parent resolution in the same transaction as vote and audit persistence. Closing changes resolution state before tallying in the same transaction, so concurrent vote/close writes conflict and retry against committed state.
- Board-pack circulation changes the draft state, snapshots eligible recipients and writes the circulation audit event in one MongoDB transaction.
- Receipt acknowledgement and its audit event are committed together.
- Board-pack listing filters readable classifications before pagination and total counting.
- These operations require MongoDB replica-set or sharded-cluster transaction support.
