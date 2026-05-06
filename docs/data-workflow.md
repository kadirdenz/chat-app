# Data Workflow

This document defines how every request flows through the system. All implementation must follow this workflow exactly.

---

## NestJS Execution Order

```text
Request
  │
  ▼
MIDDLEWARE ──► GUARDS ──► INTERCEPTORS (before) ──► PIPES ──► HANDLER ──► INTERCEPTORS (after)
                                                                              │
                                                                    EXCEPTION FILTER (on error)
                                                                              │
                                                                              ▼
                                                                          Response
```

---

## Layer 1: Middleware

### ClientTypeMiddleware

- Reads `X-Client-Type` header from request
- Valid values: `web`, `mobile`, `desktop`
- If missing or invalid: defaults to `web`
- Sets `request.clientType` for downstream use
- Applied to all routes via `AppModule.configure()`

```text
Header: X-Client-Type: mobile
  → request.clientType = 'mobile'

Header: (missing)
  → request.clientType = 'web'
```

---

## Layer 2: Guards

Guards run sequentially. If any guard returns `false`, the request is rejected immediately.

### Guard 1: AppCheckGuard

- Reads `X-Firebase-AppCheck` header
- Production: verifies token via `AppCheckService.verify(token)`
- Development (`NODE_ENV !== 'production'`): always passes (mock mode)
- Rejects with `403 Forbidden` on failure

### Guard 2: JwtAuthGuard

- Reads `Authorization: Bearer <token>` header
- Validates JWT signature and expiration via Passport `JwtStrategy`
- Extracts payload `{ sub: userId, email }` and loads user
- Sets `request.user = { id, email, name }`
- Rejects with `401 Unauthorized` on failure

### Public Routes (guard bypass)

- `POST /api/auth/login` — decorated with `@Public()` to skip both guards

```text
Request with valid token:
  AppCheckGuard ✓ → JwtAuthGuard ✓ → continue

Request with invalid JWT:
  AppCheckGuard ✓ → JwtAuthGuard ✗ → 401 Unauthorized

Request without AppCheck (production):
  AppCheckGuard ✗ → 403 Forbidden (never reaches JwtAuthGuard)
```

---

## Layer 3: Interceptors (before handler)

### LoggingInterceptor

- Records timestamp at request entry
- Logs: HTTP method, path, userId (from request.user), clientType, request body size
- After handler completes: logs response status code, duration in ms
- Format: structured JSON in production, pretty-printed in development

```text
→ [REQ] POST /api/chats/abc-123/completion | user: usr-456 | client: mobile
← [RES] POST /api/chats/abc-123/completion | 200 | 1523ms
```

---

## Layer 4: Pipes

### ValidationPipe (global)

- Uses `class-validator` + `class-transformer`
- Validates incoming DTO based on decorators (@IsString, @IsEmail, @IsOptional, etc.)
- Options: `transform: true`, `whitelist: true` (strips unknown properties)
- Throws `BadRequestException` with details on validation failure

---

## Layer 5: Route Handler → Service → Repository

This is where business logic lives. The flow is always:

```text
Controller (HTTP concerns only)
  → receives validated DTO + @CurrentUser() + @ClientType()
  → delegates to Service

Service (business logic)
  → reads feature flags from FeatureFlagsService
  → applies business rules
  → selects strategy if needed
  → calls Repository for data

Repository (data access only)
  → builds Prisma queries
  → handles pagination logic
  → returns raw data to Service
```

### Endpoint: POST /api/auth/login

```text
AuthController.login(dto: LoginDto)
  │
  ▼
AuthService.login(email, name)
  │
  ├─ UsersRepository.findByEmail(email)
  │   └─ prisma.user.findUnique({ where: { email } })
  │
  ├─ if not found → UsersRepository.create({ email, name })
  │   └─ prisma.user.create({ data: { email, name } })
  │
  └─ JwtService.sign({ sub: user.id, email: user.email })
     │
     ▼
  Response: { accessToken: "eyJ...", user: { id, email, name } }
```

### Endpoint: GET /api/chats

```text
ChatsController.listChats(@CurrentUser() user, @Query() query: ChatListQueryDto)
  │
  ▼
ChatsService.listChats(userId, query)
  │
  ├─ FeatureFlagsService.getFlag<number>('PAGINATION_LIMIT')
  │   └─ returns 20 (or whatever is configured)
  │
  ├─ limit = clamp(query.limit || flagLimit, 10, 100)
  │
  └─ ChatsRepository.findByUserId(userId, { limit, cursor: query.cursor })
     │
     ├─ prisma.chat.findMany({
     │    where: { userId },
     │    orderBy: { createdAt: 'desc' },
     │    take: limit + 1,            // fetch one extra to determine hasNextPage
     │    ...(cursor && { cursor: { id: cursor }, skip: 1 })
     │  })
     │
     ├─ hasNextPage = results.length > limit
     ├─ data = results.slice(0, limit)
     └─ nextCursor = hasNextPage ? data[data.length - 1].id : null
        │
        ▼
  Response: { data: Chat[], meta: { hasNextPage, nextCursor } }
```

### Endpoint: GET /api/chats/:chatId/history

```text
ChatsController.getChatHistory(@CurrentUser() user, @Param('chatId') chatId, @Query() query)
  │
  ▼
ChatsService.getChatHistory(userId, chatId, query)
  │
  ├─ ChatsRepository.verifyChatOwnership(chatId, userId)
  │   └─ prisma.chat.findFirst({ where: { id: chatId, userId } })
  │   └─ if null → throw ForbiddenException('You do not have access to this chat')
  │
  ├─ FeatureFlagsService.getFlag<boolean>('CHAT_HISTORY_ENABLED')
  │
  ├─ if true → ChatsRepository.findMessages(chatId, { limit, cursor })
  │   └─ Same cursor-based pagination as chats
  │
  └─ if false → ChatsRepository.findMessages(chatId, { limit: 10, order: 'desc' })
     └─ Returns last 10 messages only, meta.truncated = true
        │
        ▼
  Response: { data: Message[], meta: { hasNextPage, nextCursor, truncated? } }
```

### Endpoint: POST /api/chats/:chatId/completion

```text
ChatsController.completion(@CurrentUser() user, @Param('chatId') chatId, @Body() dto, @Res() res)
  │
  ▼
ChatsService.completion(userId, chatId, dto, res)
  │
  ├─ ChatsRepository.verifyChatOwnership(chatId, userId)
  │   └─ throw ForbiddenException if not owner
  │
  ├─ ChatsRepository.createMessage(chatId, 'user', dto.message)
  │   └─ prisma.message.create({ data: { chatId, role: 'user', content: dto.message } })
  │
  ├─ Fetch recent messages for AI context:
  │   ChatsRepository.findMessages(chatId, { limit: 50, order: 'asc' })
  │
  ├─ FeatureFlagsService.getFlag<boolean>('STREAMING_ENABLED')
  │
  ├─ if true → StreamingCompletionStrategy.execute(messages, res)
  │   │
  │   ├─ res.setHeader('Content-Type', 'text/event-stream')
  │   ├─ res.setHeader('Cache-Control', 'no-cache')
  │   ├─ res.setHeader('Connection', 'keep-alive')
  │   │
  │   ├─ emit: { type: 'thinking', content: 'Processing...' }
  │   │
  │   ├─ FeatureFlagsService.getFlag<boolean>('AI_TOOLS_ENABLED')
  │   │   └─ if true → AiService.streamCompletion(messages, tools)
  │   │   └─ if false → AiService.streamCompletion(messages)
  │   │
  │   ├─ for each tool call:
  │   │   emit: { type: 'tool_execution', tool: name, params, result }
  │   │
  │   ├─ for each text chunk:
  │   │   emit: { type: 'content_delta', content: 'chunk...' }
  │   │
  │   ├─ ChatsRepository.createMessage(chatId, 'assistant', fullContent)
  │   │
  │   ├─ emit: { type: 'done', content: fullContent, messageId: msg.id }
  │   │
  │   └─ res.end()
  │
  └─ if false → RegularCompletionStrategy.execute(messages, res)
      │
      ├─ Check AI_TOOLS_ENABLED flag (same as above)
      ├─ AiService.generateCompletion(messages, tools?)
      ├─ ChatsRepository.createMessage(chatId, 'assistant', content)
      │
      └─ res.json({
           message: { id, role: 'assistant', content, createdAt },
           toolExecutions: [{ tool, params, result }]  // empty if tools disabled
         })
```

---

## Layer 6: Exception Filter

### GlobalExceptionFilter

Catches any unhandled exception from any layer and returns a consistent response:

```text
Any exception thrown at any layer
  │
  ▼
GlobalExceptionFilter.catch(exception, host)
  │
  ├─ HttpException → use exception's status and message
  ├─ PrismaClientKnownRequestError → map to appropriate HTTP status
  └─ Unknown error → 500 Internal Server Error
     │
     ▼
  Response: {
    statusCode: number,
    error: string,
    message: string,
    timestamp: string (ISO),
    path: string
  }
```

---

## Feature Flag Resolution Flow

Every feature flag read follows this exact chain:

```text
FeatureFlagsService.getFlag<T>(key)
  │
  ├─ 1. Check in-memory cache (refreshed from Firebase every 60s)
  │     → if found → return parsed value
  │
  ├─ 2. Check ENV variable: process.env[key]
  │     → if defined → parse (boolean: 'true'/'false', number: parseInt) → return
  │
  └─ 3. Return hardcoded default from DEFAULTS map
```

### Defaults Map

```text
STREAMING_ENABLED    → true
PAGINATION_LIMIT     → 20 (clamped to 10-100 at usage site)
AI_TOOLS_ENABLED     → true
CHAT_HISTORY_ENABLED → true
```

### Cache Refresh Cycle

```text
App startup → fetch Firebase Remote Config template → populate cache
  │
  every 60 seconds → re-fetch → update cache
  │
  on fetch failure → log warning → keep existing cache → fallback to ENV/defaults
```
