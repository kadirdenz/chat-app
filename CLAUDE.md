# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

AppNation case study: AI-powered chat system backend. NestJS + TypeScript, Firebase Remote Config feature flags, Prisma + PostgreSQL, JWT auth, SSE streaming.

## Tech Stack

- **Framework**: NestJS (TypeScript)
- **ORM**: Prisma + PostgreSQL
- **Auth**: JWT (simplified) + Firebase App Check (mock)
- **Feature Flags**: Firebase Remote Config → ENV → Hardcoded default fallback chain
- **Streaming**: Server-Sent Events (SSE)
- **Package Manager**: npm

## Commands

- `npm install` — install dependencies
- `npm run start:dev` — run in development mode (watch)
- `npm run build` — compile TypeScript
- `npm run start:prod` — run production build
- `npm run test` — run unit tests
- `npm run test:e2e` — run end-to-end tests
- `npm run test -- --testPathPattern=<pattern>` — run a single test file
- `npm run lint` — run ESLint
- `npx prisma migrate dev` — run database migrations
- `npx prisma db seed` — seed test data
- `docker-compose up -d` — start PostgreSQL locally

## Architecture Summary

### Endpoints

1. `POST /api/auth/login` — mock login, returns JWT (public, no guard)
2. `GET /api/chats` — list user's chats (paginated, respects PAGINATION_LIMIT flag)
3. `GET /api/chats/:chatId/history` — message history (respects CHAT_HISTORY_ENABLED flag)
4. `POST /api/chats/:chatId/completion` — AI completion (SSE or JSON, respects STREAMING_ENABLED flag)

### Feature Flags (Firebase Remote Config)

| Flag | Type | Default | Effect |
| ---- | ---- | ------- | ------ |
| STREAMING_ENABLED | boolean | true | SSE stream vs JSON response on completion |
| PAGINATION_LIMIT | number | 20 | Max items in chat list (range: 10-100) |
| AI_TOOLS_ENABLED | boolean | true | AI can use mocked tools or not |
| CHAT_HISTORY_ENABLED | boolean | true | Full history vs last 10 messages |
| RATE_LIMIT_PER_MINUTE | number | 60 | Max requests per minute on completion endpoint |

### Design Patterns (mandatory per case study)

- **Dependency Injection** — NestJS built-in
- **Service Pattern** — business logic in services, not controllers
- **Repository Pattern** — database access abstracted behind repository classes
- **Singleton Pattern** — PrismaService, ConfigService, FirebaseService, FeatureFlagsService (all @Global modules)
- **Strategy Pattern** — StreamingCompletionStrategy vs RegularCompletionStrategy selected at runtime by feature flag

### Database Schema (Prisma)

- **User** (id, email, name, tier(enum: FREE/STARTUP/ENTERPRISE), chats[], timestamps)
- **Chat** (id, title, userId→User, messages[], lastMessageAt, timestamps, @@index([userId, lastMessageAt]))
- **Message** (id, chatId→Chat, role(enum), content @db.Text, metadata Json?, createdAt, @@index([chatId, createdAt]))

Relations: User 1→N Chat 1→N Message. Cascade delete on both. Chat list ordered by lastMessageAt (most recent activity first).

## Documentation Reference

All implementation decisions are documented in the `docs/` directory. **These documents are the source of truth.** When working on any topic below, read the relevant doc first:

| Topic | File | What's inside |
| ----- | ---- | ------------- |
| Request/response lifecycle | `docs/data-workflow.md` | Full request flow through every layer: middleware → guards → interceptors → pipes → handler → exception filter. Every endpoint's step-by-step data path. Feature flag resolution chain. |
| Folder structure | `docs/folder-structure.md` | Complete file tree, module dependency graph, singleton module table. |
| API contracts | `docs/api-contracts.md` | Request/response types, headers, query params, error codes, SSE event format for every endpoint. |
| Auth & JWT | `docs/auth-and-jwt.md` | JWT payload structure, seed users (3 tiers), login flow, token-to-feature-flag integration, RequestUser type. |
| Database schema | `docs/database-schema.md` | Final Prisma schema, field decisions with rationale, indexes, changes from case study base schema. |
| Case study requirements | `docs/Software Engineer Case Study .pdf` | Original requirements from AppNation. |

## Rules

- **No code without tests.** Every `.ts` file in `src/` must have a corresponding `.spec.ts` test file next to it. Do not implement or modify any source file without writing or updating its unit test. Run `npm test` after every change to verify tests pass.
- **Follow the documented workflow exactly.** The data flow defined in `docs/data-workflow.md` is the canonical reference. Do not deviate from it.
- **Do not modify the documented architecture without asking first.** If you think a flow should change, a file should be in a different location, or a pattern should be different — ask the user before making any changes.
- **If you cannot find a referenced file path or doc, stop and ask.** Do not guess or create alternatives.
- **Stay within the folder structure.** New files must follow the layout defined in `docs/folder-structure.md`. If you believe a file belongs elsewhere, ask before creating it.
