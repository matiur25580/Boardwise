# Architecture

Boardwise is a TypeScript monorepo with a React operator workspace and an Express API backed by MongoDB/Mongoose.

## Foundation boundaries
- The API owns validation, authorization boundaries (introduced in the identity milestone), persistence and stable errors.
- The web app is a presentation layer and is not the source of truth for governance decisions.
- MongoDB is the intended system of record. This milestone adds no governance-domain collections or workflows.
- Liveness is process-level. Readiness explicitly reports that database connectivity is not yet wired into the health endpoint; the API process itself requires MongoDB before listening.

## Planned domains
Meetings and agendas, board materials and evidence references, director records, resolutions and voting, action register and audit history. These will be tenant-scoped after identity and membership are implemented.

## Decision and attendance domain
- `Resolution` belongs to one organization and meeting, with draft/open/closed lifecycle, configurable quorum/approval percentages and a persisted outcome.
- `ResolutionVote` is unique by organization, resolution and voter; only active director memberships can cast a ballot during the open window.
- `MeetingAttendance` is unique by organization, meeting and member; manager writes verify both the meeting and active membership are in the request's verified tenant.
- Closing a resolution calculates the quorum and approval outcome from the active director count and recorded votes. The rules are application workflow, not jurisdiction-specific legal logic.
- Decision and attendance writes create audit events; audit storage remains application-append-oriented, not tamper-proof.
