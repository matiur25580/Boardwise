# Boardwise

**Corporate board governance operations workspace** for coordinating board meetings, agendas, materials, decisions, director responsibilities and action follow-through.

## Milestone 1 — Enterprise foundation
This branch establishes the MERN + TypeScript monorepo, API security baseline, developer workflow, tests, containers and responsive governance workspace shell.

### Stack
React 19, TypeScript, Vite, Node.js 22, Express 5, MongoDB 8, Mongoose 8, Zod, Pino, Helmet, Vitest, Supertest, GitHub Actions and Docker.

## Quick start
1. Copy .env.example to .env and configure values.
2. Run npm install.
3. Start MongoDB locally, then run npm run dev for the API.
4. In another terminal run npm run dev:web for the frontend.
5. API liveness: GET http://localhost:4000/health/live.

Or run docker compose up --build.

## Scope honesty
This is a foundation preview, not a complete or production-certified board portal. Authentication, tenant membership, meeting workflows, secure board-pack delivery, voting/resolutions, action tracking, audit history and external integrations are not implemented in this milestone. Future modules are explicitly labelled planned. Do not use real privileged board information or director PII in this preview.

See docs/ARCHITECTURE.md and docs/SECURITY.md.
