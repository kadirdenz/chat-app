# Chat App Backend

AI-powered chat system backend built with NestJS, TypeScript, Prisma, and Firebase.

## Tech Stack

- **Runtime:** Node.js + TypeScript
- **Framework:** NestJS
- **Database:** PostgreSQL + Prisma ORM
- **Auth:** JWT (simplified)
- **Security:** Firebase App Check
- **Feature Flags:** Firebase Remote Config
- **Streaming:** Server-Sent Events (SSE)

## Prerequisites

- Node.js 20+
- Docker & Docker Compose
- Firebase project with Remote Config enabled

## Quick Start

```bash
# 1. Clone and install
git clone https://github.com/kadirdeniz/chat-app.git
cd chat-app
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env with your Firebase project ID

# 3. Place Firebase service account key
# Download from Firebase Console > Project Settings > Service Accounts
# Save as firebase-service-account.json in project root

# 4. Start everything with Docker
docker compose up -d --build
# This will: start PostgreSQL → run migrations → seed data → start app

# 5. App is running at http://localhost:3000
```

### Without Docker

```bash
# Start PostgreSQL separately, then:
npx prisma migrate dev
npx prisma db seed
npm run start:dev
```

## API Endpoints

| Method | Endpoint | Auth | Description |
| ------ | -------- | ---- | ----------- |
| POST | `/api/auth/login` | No | Login with email, returns JWT |
| GET | `/api/chats` | Yes | List user's chats (paginated) |
| GET | `/api/chats/:chatId/history` | Yes | Message history for a chat |
| POST | `/api/chats/:chatId/completion` | Yes | AI completion (SSE or JSON) |

### Usage

```bash
# Login (seed users: free@test.com, startup@test.com, enterprise@test.com)
TOKEN=$(curl -s http://localhost:3000/api/auth/login \
  -X POST -H "Content-Type: application/json" \
  -d '{"email":"free@test.com","name":"Free User"}' \
  | jq -r '.accessToken')

# List chats
curl http://localhost:3000/api/chats \
  -H "Authorization: Bearer $TOKEN"

# Chat history
curl http://localhost:3000/api/chats/{chatId}/history \
  -H "Authorization: Bearer $TOKEN"

# Completion (streaming)
curl http://localhost:3000/api/chats/{chatId}/completion \
  -X POST -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"message":"What is the weather in Istanbul?"}'
```

A Postman collection is available at `docs/chat-app.postman_collection.json`.

## Feature Flags

Feature flags are managed via Firebase Remote Config with ENV fallback:

| Flag | Type | Default | Effect |
| ---- | ---- | ------- | ------ |
| STREAMING_ENABLED | boolean | true | SSE stream vs JSON response |
| PAGINATION_LIMIT | number | 20 | Max items per page (10-100) |
| AI_TOOLS_ENABLED | boolean | true | Enable/disable tool execution |
| CHAT_HISTORY_ENABLED | boolean | true | Full history vs last 10 messages |
| RATE_LIMIT_PER_MINUTE | number | 60 | Rate limit on completion endpoint |

Flags resolve in order: **Firebase Remote Config → ENV variable → hardcoded default**.

Change a flag in Firebase Console → takes effect within 60 seconds, no restart needed.

A Remote Config template is available at `firebase-remote-config-template.json` for quick setup.

## Architecture

### Request Flow

```
Request → ClientTypeMiddleware → AppCheckGuard → JwtAuthGuard
        → LoggingInterceptor → ValidationPipe → Route Handler
        → LoggingInterceptor (response) → GlobalExceptionFilter (on error)
```

### Design Patterns

- **Dependency Injection** — NestJS built-in IoC container
- **Service Pattern** — Business logic in services, controllers handle HTTP only
- **Repository Pattern** — Database access abstracted behind repository classes
- **Singleton Pattern** — PrismaService, FirebaseService, FeatureFlagsService as @Global modules
- **Strategy Pattern** — StreamingCompletionStrategy vs RegularCompletionStrategy, selected at runtime by STREAMING_ENABLED flag

### Database Schema

```
User (1) ──► (N) Chat (1) ──► (N) Message

User:    id, email, name, tier (FREE/STARTUP/ENTERPRISE)
Chat:    id, title, userId, lastMessageAt
Message: id, chatId, role (user/assistant), content, metadata
```

### Project Structure

```
src/
├── common/          Decorators, guards, interceptors, middleware, filters
├── config/          Environment configuration
├── prisma/          Database connection (singleton)
├── firebase/        Firebase Admin SDK, App Check service
├── feature-flags/   Remote Config integration with fallback chain
├── auth/            JWT authentication, login endpoint
├── users/           User repository
├── chats/           Chat endpoints, service, repository, strategies
└── ai/              Mock AI service, tool registry
```

## Seed Users

| Email | Tier | Purpose |
| ----- | ---- | ------- |
| free@test.com | FREE | Restricted features |
| startup@test.com | STARTUP | Mid-tier features |
| enterprise@test.com | ENTERPRISE | Full feature set |

Each user has 3 chats with 10 messages each.

## Scripts

```bash
npm run start:dev    # Development with hot reload
npm run build        # Compile TypeScript
npm run start:prod   # Run production build
npm test             # Run unit tests (88 tests)
npm run lint         # ESLint
npx prisma studio    # Visual database browser
```

## Documentation

Detailed docs are in the `docs/` directory:

- `data-workflow.md` — Request flow through every layer
- `api-contracts.md` — Request/response types per endpoint
- `database-schema.md` — Schema decisions with rationale
- `auth-and-jwt.md` — JWT structure, seed users
- `folder-structure.md` — File tree and module dependencies
- `firebase-setup.md` — Step-by-step Firebase setup guide
