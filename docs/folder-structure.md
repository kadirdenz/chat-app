# Folder Structure

```text
chat-app/
├── docker-compose.yml                   # PostgreSQL for local dev
├── Dockerfile                           # Multi-stage build
├── .env.example                         # Environment template
├── nest-cli.json
├── package.json
├── tsconfig.json
├── tsconfig.build.json
│
├── prisma/
│   ├── schema.prisma                    # User, Chat, Message models
│   ├── seed.ts                          # Test data seeder
│   └── migrations/                      # Auto-generated
│
├── docs/
│   ├── architecture.md                  # Request flow, endpoint flows, feature flags
│   ├── folder-structure.md              # This file
│   └── api-contracts.md                 # Request/Response types per endpoint
│
└── src/
    ├── main.ts                          # Bootstrap: global prefix, pipes, filters, interceptors
    ├── app.module.ts                    # Root module: imports, middleware config
    │
    ├── common/                          # Shared utilities — no business logic
    │   ├── decorators/
    │   │   ├── current-user.decorator.ts    # @CurrentUser() extracts request.user
    │   │   └── client-type.decorator.ts     # @ClientType() extracts request.clientType
    │   ├── filters/
    │   │   └── global-exception.filter.ts   # Catches all exceptions → consistent JSON
    │   ├── guards/
    │   │   ├── app-check.guard.ts           # Firebase App Check token verification
    │   │   └── jwt-auth.guard.ts            # JWT Bearer token validation
    │   ├── interceptors/
    │   │   └── logging.interceptor.ts       # Structured logging: request in → response out
    │   ├── middleware/
    │   │   └── client-type.middleware.ts     # Reads X-Client-Type header → request.clientType
    │   ├── interfaces/
    │   │   └── pagination.interface.ts      # PaginatedResult<T>, PaginationOptions
    │   └── dto/
    │       └── pagination-query.dto.ts      # Base DTO: cursor, limit, order
    │
    ├── config/                          # @Global singleton
    │   ├── config.module.ts             # Registers @nestjs/config with typed factory
    │   └── configuration.ts             # Returns typed config object from env
    │
    ├── prisma/                          # @Global singleton
    │   ├── prisma.module.ts             # Exports PrismaService globally
    │   └── prisma.service.ts            # Extends PrismaClient, OnModuleInit/Destroy
    │
    ├── firebase/                        # @Global singleton
    │   ├── firebase.module.ts           # Exports FirebaseService, AppCheckService
    │   ├── firebase.service.ts          # firebase-admin.initializeApp(), holds app ref
    │   └── app-check.service.ts         # verifyToken() — mock in dev, real in prod
    │
    ├── feature-flags/                   # @Global singleton
    │   ├── feature-flags.module.ts      # Exports FeatureFlagsService globally
    │   ├── feature-flags.service.ts     # Fallback: Remote Config → ENV → default
    │   └── feature-flags.constants.ts   # Flag keys, types, defaults, ranges
    │
    ├── auth/
    │   ├── auth.module.ts               # Imports JwtModule, PassportModule
    │   ├── auth.controller.ts           # POST /api/auth/login (public)
    │   ├── auth.service.ts              # login(): find/create user → sign JWT
    │   ├── strategies/
    │   │   └── jwt.strategy.ts          # Passport JWT extraction + validation
    │   └── dto/
    │       └── login.dto.ts             # { email: string, name: string }
    │
    ├── users/
    │   ├── users.module.ts              # Exports UsersService
    │   ├── users.service.ts             # Thin layer over repository
    │   └── users.repository.ts          # findById, findByEmail, create
    │
    ├── chats/
    │   ├── chats.module.ts              # Imports AiModule, registers strategies
    │   ├── chats.controller.ts          # 3 core endpoints
    │   ├── chats.service.ts             # Reads flags → picks strategy → delegates
    │   ├── chats.repository.ts          # CRUD + pagination + ownership verification
    │   ├── dto/
    │   │   ├── chat-list-query.dto.ts       # extends PaginationQueryDto
    │   │   ├── chat-history-query.dto.ts    # extends PaginationQueryDto
    │   │   └── completion-request.dto.ts    # { message: string }
    │   └── strategies/
    │       ├── completion-strategy.interface.ts  # execute(chatId, dto, res)
    │       ├── streaming-completion.strategy.ts  # SSE: event stream
    │       └── regular-completion.strategy.ts    # JSON: single response
    │
    └── ai/
        ├── ai.module.ts                 # Exports AiService, ToolsService
        ├── ai.service.ts                # generateCompletion(), streamCompletion()
        └── tools/
            ├── tool.interface.ts        # { name, description, execute(params) }
            ├── tools.service.ts         # Tool registry + dispatch
            └── weather.tool.ts          # Mock getCurrentWeather
```

## Module Dependency Graph

```text
AppModule
├── ConfigModule          (no deps)
├── PrismaModule          (depends on: ConfigModule)
├── FirebaseModule        (depends on: ConfigModule)
├── FeatureFlagsModule    (depends on: FirebaseModule, ConfigModule)
├── AuthModule            (depends on: UsersModule)
├── UsersModule           (depends on: PrismaModule)
├── ChatsModule           (depends on: AiModule, FeatureFlagsModule, PrismaModule)
└── AiModule              (depends on: FeatureFlagsModule)
```

## Singleton Modules (@Global)

These modules are registered once and available everywhere without re-importing:

| Module | Service | Why Singleton |
| ------ | ------- | ------------- |
| PrismaModule | PrismaService | Single DB connection pool |
| ConfigModule | ConfigService | Single config source |
| FirebaseModule | FirebaseService | Single Firebase Admin app instance |
| FeatureFlagsModule | FeatureFlagsService | Single cache, single refresh interval |
