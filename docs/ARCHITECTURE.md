# Architecture

Boardwise is a TypeScript monorepo with a React operator workspace and an Express API backed by MongoDB/Mongoose.

## Foundation boundaries
- The API owns validation, authorization boundaries (introduced in the identity milestone), persistence and stable errors.
- The web app is a presentation layer and is not the source of truth for governance decisions.
- MongoDB is the intended system of record. This milestone adds no governance-domain collections or workflows.
- Liveness is process-level. Readiness explicitly reports that database connectivity is not yet wired into the health endpoint; the API process itself requires MongoDB before listening.

## Planned domains
Meetings and agendas, board materials and evidence references, director records, resolutions and voting, action register and audit history. These will be tenant-scoped after identity and membership are implemented.
