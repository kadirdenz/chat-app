# Authentication & JWT

## Overview

No sign-up endpoint exists. Users are pre-seeded in the database. The login endpoint finds the user by email and returns a signed JWT. No password — this is a simplified auth flow per case study requirements.

## Login Flow

```text
POST /api/auth/login { email: "enterprise@test.com", name: "Enterprise User" }
  │
  ├─ Find user by email in DB
  │   └─ Not found? → 401 Unauthorized
  │
  ├─ Sign JWT with user data
  │
  └─ Return { accessToken, user }
```

**Important:** Login does NOT create users. Users must exist in the database (via seed). This keeps auth simple and predictable for testing.

## JWT Payload

```json
{
  "sub": "550e8400-e29b-41d4-a716-446655440000",
  "email": "enterprise@test.com",
  "name": "Enterprise User",
  "tier": "ENTERPRISE",
  "iat": 1717580400,
  "exp": 1717666800
}
```

| Field | Type | Description |
| ----- | ---- | ----------- |
| sub | string (uuid) | User ID — primary identifier |
| email | string | User email |
| name | string | User display name |
| tier | string | User subscription tier: FREE, STARTUP, ENTERPRISE |
| iat | number | Issued at (auto, epoch seconds) |
| exp | number | Expires at (auto, 24h from iat) |

**The `tier` field MUST be in the JWT.** Feature flags can behave differently per tier. The `FeatureFlagsService` uses `tier` from the token to resolve tier-specific flag values via Firebase Remote Config conditions.

## JWT Configuration

```text
Secret:     JWT_SECRET env variable (default: 'dev-secret' in development)
Algorithm:  HS256
Expiration: 24h
```

## JwtStrategy (Passport)

```text
Extract token from: Authorization: Bearer <token>
Validate: signature + expiration
Return to request.user:
  {
    id:    payload.sub,
    email: payload.email,
    name:  payload.name,
    tier:  payload.tier
  }
```

## Seed Users

Three users, one per tier. Each has pre-created chats with messages for testing.

| Email | Name | Tier | Purpose |
| ----- | ---- | ---- | ------- |
| free@test.com | Free User | FREE | Test restricted features (no streaming, limited history) |
| startup@test.com | Startup User | STARTUP | Test mid-tier features |
| enterprise@test.com | Enterprise User | ENTERPRISE | Test full feature set |

### Seed Data Per User

Each user gets:
- **3 chats** with different titles
- **Each chat has 15 messages** (alternating user/assistant roles)
- Timestamps spread across last 7 days (for realistic pagination testing)
- At least one chat should have a tool execution message (role: tool, with metadata)

### Seed Script Location

`prisma/seed.ts` — registered in `package.json` under `"prisma": { "seed": "ts-node prisma/seed.ts" }`

## Token Usage in Feature Flags

Firebase Remote Config supports **conditions** based on custom attributes. The user's tier from the JWT is used to resolve tier-specific flag values:

```text
Request with JWT (tier: FREE)
  → JwtAuthGuard extracts tier from token
  → Controller passes tier to Service
  → FeatureFlagsService.getFlag('STREAMING_ENABLED', { tier: 'FREE' })
    → Firebase condition: if tier == FREE → false
    → Firebase condition: if tier == ENTERPRISE → true
```

This allows per-tier feature control without code changes:
- Firebase Console: set STREAMING_ENABLED = false for FREE tier
- FREE users get JSON responses, ENTERPRISE users get SSE streams
- Change takes effect within 60 seconds, no deploy needed

## Request.user Type

```typescript
interface RequestUser {
  id: string;
  email: string;
  name: string;
  tier: 'FREE' | 'STARTUP' | 'ENTERPRISE';
}
```

This is what `@CurrentUser()` decorator returns. Available in all guarded endpoints.
