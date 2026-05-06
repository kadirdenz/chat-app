# Database Schema

## Entity Relationships

```text
User (1) ──► (N) Chat (1) ──► (N) Message
```

## Final Schema

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum UserTier {
  FREE
  STARTUP
  ENTERPRISE
}

enum MessageRole {
  user
  assistant
}

model User {
  id        String   @id @default(uuid())
  email     String   @unique
  name      String
  tier      UserTier @default(FREE)
  chats     Chat[]
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Chat {
  id            String    @id @default(uuid())
  title         String
  userId        String
  user          User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  messages      Message[]
  lastMessageAt DateTime  @default(now())
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  @@index([userId, lastMessageAt])
}

model Message {
  id        String      @id @default(uuid())
  chatId    String
  chat      Chat        @relation(fields: [chatId], references: [id], onDelete: Cascade)
  role      MessageRole
  content   String      @db.Text
  metadata  Json?
  createdAt DateTime    @default(now())

  @@index([chatId, createdAt])
}
```

## Field Decisions

### User.tier (UserTier enum)

- Case study says: "different user segments (enterprise, startup, individual developers) who require different feature sets based on their subscription tier"
- Feature flags resolve differently per tier via Firebase Remote Config conditions
- The tier is included in JWT payload so every request carries it without DB lookup

### Chat.lastMessageAt

- Chat list is ordered by **last activity** (most recently messaged chat first), not by creation time
- `updatedAt` is not suitable — it updates on any field change (e.g., title rename)
- `lastMessageAt` is updated **only** when a new message is created in the chat
- Index is `@@index([userId, lastMessageAt])` for efficient sorted queries

**Update rule:** Every time a message is created, the chat's `lastMessageAt` must also be updated:

```text
ChatsRepository.createMessage(chatId, role, content, metadata?)
  → transaction:
    1. prisma.message.create({ data: { chatId, role, content, metadata } })
    2. prisma.chat.update({ where: { id: chatId }, data: { lastMessageAt: new Date() } })
```

### Message.role (MessageRole enum, not String)

- Case study uses `String` with comment `// 'user' or 'assistant'`
- Enum prevents invalid values at DB level
- Only `user` and `assistant` — no `system` or `tool` roles needed in current scope
- Tool execution data is stored in `metadata` Json field, not as a separate role
- Satisfies "TypeScript best practices" evaluation criteria

### Message.metadata (Json?, optional)

- Stores tool execution details when AI_TOOLS_ENABLED = true
- Optional — null for regular user/assistant messages
- Structure when present:

```json
{
  "toolExecutions": [
    {
      "tool": "getCurrentWeather",
      "params": { "city": "Istanbul" },
      "result": { "temp": 22, "condition": "sunny" }
    }
  ]
}
```

### Message has no updatedAt

- Messages are immutable in chat systems — they are created once and never edited
- Removing `updatedAt` is intentional, not an oversight

### Cascade Deletes

- `User deleted → all Chats deleted → all Messages deleted`
- Prevents orphan records
- Uses `onDelete: Cascade` on both relations

## Indexes

| Model | Index | Purpose |
| ----- | ----- | ------- |
| User | email (unique) | Login lookup |
| Chat | [userId, lastMessageAt] | List user's chats ordered by last activity |
| Message | [chatId, createdAt] | List messages in a chat ordered by time |

## Changes from Case Study Base Schema

| Change | Reason | Case Study Reference |
| ------ | ------ | -------------------- |
| Added `UserTier` enum + `User.tier` | Tier-based feature flag resolution | Business Context, page 1 |
| Added `Chat.lastMessageAt` | Order chats by last activity, not creation | Practical UX requirement for chat list |
| `role` changed from String to `MessageRole` enum (user, assistant) | Type safety, prevents invalid values | Evaluation: "TypeScript best practices" |
| Added `Message.metadata` (Json?) | Store tool execution results | Bonus: Mocked Tool Support, page 6 |
| Removed `Message.updatedAt` | Messages are immutable | Chat system convention |
| Added `onDelete: Cascade` | Prevent orphan records | Best practice |
| Changed Chat index to `[userId, lastMessageAt]` | Query efficiency for activity-ordered list | Performance requirement |
