# Chat App Backend

AI-powered chat system backend built with NestJS, TypeScript, Prisma, and Firebase.

## Tech Stack

- **Runtime:** Node.js + TypeScript
- **Framework:** NestJS
- **Database:** PostgreSQL + Prisma ORM
- **Auth:** JWT (simplified)
- **Security:** Firebase App Check
- **Feature Flags:** Firebase Remote Config (with ENV fallback)
- **AI:** Google Gemini 2.0 Flash (with mock fallback)
- **Streaming:** Server-Sent Events (SSE)

## Prerequisites

- Docker & Docker Compose

That's it. No Node.js installation required — everything runs in containers.

## Getting Started

### 1. Clone the repo

```bash
git clone https://github.com/kadirdeniz/chat-app.git
cd chat-app
```

### 2. Create your .env file

```bash
cp .env.example .env
```

The app **works out of the box** with the default `.env.example` values. All features are functional using ENV-based feature flags and mock AI responses.

To unlock the full feature set, configure the optional integrations below in your `.env`:

#### Optional: Gemini AI (real AI responses instead of mock)

1. Go to [Google AI Studio](https://aistudio.google.com/apikey)
2. Click "Create API Key" (free, no credit card)
3. Add to `.env`:
   ```
   GEMINI_API_KEY=your-key-here
   ```

#### Optional: Firebase Remote Config (runtime feature flag management)

1. Create a project at [Firebase Console](https://console.firebase.google.com/)
2. Go to **Remote Config** → click "upload template" → drag `firebase-remote-config-template.json` from the project root (this sets up all 5 feature flags instantly)
3. Go to **Project Settings** → **Service Accounts** → **Generate new private key**
4. Save the downloaded JSON file to the project root
5. Add to `.env`:
   ```
   FIREBASE_PROJECT_ID=your-project-id
   FIREBASE_SERVICE_ACCOUNT_PATH=./your-downloaded-file.json
   ```

Without Firebase, feature flags are read from the ENV values in `.env` — fully functional, just not changeable at runtime.

### 3. Start everything

```bash
docker compose up -d --build
```

This will:
1. Start PostgreSQL (with health check)
2. Run database migrations and seed test data (3 users, 9 chats, 90 messages)
3. Start the NestJS app at **http://localhost:3000**

### 4. Test with Postman

Import `docs/chat-app.postman_collection.json` into Postman.

The collection is pre-configured with seed user credentials and auto-sets tokens and chat IDs. Just run the requests in order:

1. **Login** (pick any tier: Free, Startup, or Enterprise) → token auto-saved
2. **List Chats** → chatId auto-saved from first result
3. **Chat History** → returns messages for that chat
4. **Completion** → sends a message and gets an AI response (SSE stream)

#### Seed Users

| Email | Tier |
| ----- | ---- |
| free@test.com | FREE |
| startup@test.com | STARTUP |
| enterprise@test.com | ENTERPRISE |

### 5. Verify feature flags

Change a flag in `.env` and restart, or if Firebase is configured, change it in Firebase Console — takes effect within 60 seconds, no restart needed.

Try setting `STREAMING_ENABLED=false` in `.env` → restart → completion endpoint returns JSON instead of SSE stream.

## API Endpoints

| Method | Endpoint | Auth | Description |
| ------ | -------- | ---- | ----------- |
| POST | `/api/auth/login` | No | Login with email, returns JWT |
| GET | `/api/chats` | Yes | List user's chats (paginated) |
| GET | `/api/chats/:chatId/history` | Yes | Message history for a chat |
| POST | `/api/chats/:chatId/completion` | Yes | AI completion (SSE or JSON) |

## Feature Flags

| Flag | Type | Default | Effect |
| ---- | ---- | ------- | ------ |
| STREAMING_ENABLED | boolean | true | SSE stream vs JSON response |
| PAGINATION_LIMIT | number | 20 | Max items per page (10-100) |
| AI_TOOLS_ENABLED | boolean | true | Enable/disable tool execution |
| CHAT_HISTORY_ENABLED | boolean | true | Full history vs last 10 messages |
| RATE_LIMIT_PER_MINUTE | number | 60 | Rate limit on completion endpoint |

Resolution order: **Firebase Remote Config → ENV variable → hardcoded default**

## Architecture

### Request Flow

```text
Request → ClientTypeMiddleware → AppCheckGuard → JwtAuthGuard
        → LoggingInterceptor → ValidationPipe → Route Handler
        → LoggingInterceptor (response) → GlobalExceptionFilter (on error)
```

### Design Patterns

- **Dependency Injection** — NestJS built-in IoC container
- **Service Pattern** — Business logic in services, controllers handle HTTP only
- **Repository Pattern** — Database access abstracted behind repository classes
- **Singleton Pattern** — PrismaService, FirebaseService, AppConfigService as @Global modules
- **Strategy Pattern** — StreamingCompletionStrategy vs RegularCompletionStrategy, selected at runtime by STREAMING_ENABLED flag

### Database Schema

```text
User (1) ──► (N) Chat (1) ──► (N) Message

User:    id, email, name, tier (FREE/STARTUP/ENTERPRISE)
Chat:    id, title, userId, lastMessageAt
Message: id, chatId, role (user/assistant), content, metadata
```

### Project Structure

```text
src/
├── common/          Decorators, guards, interceptors, middleware, filters
├── config/          Typed configuration (AppConfigService)
├── prisma/          Database connection (singleton)
├── firebase/        Firebase Admin SDK, App Check service
├── feature-flags/   Remote Config integration with fallback chain
├── auth/            JWT authentication, login endpoint
├── users/           User service and repository
├── chats/           Chat endpoints, service, repository, strategies
└── ai/              Gemini AI with circuit breaker, tool registry
```

## Scripts

```bash
npm run start:dev    # Development with hot reload
npm run build        # Compile TypeScript
npm run start:prod   # Run production build
npm test             # Run unit tests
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
