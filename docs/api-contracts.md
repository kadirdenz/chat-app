# API Contracts

All endpoints are prefixed with `/api`. Protected endpoints require `Authorization: Bearer <token>` header.

---

## POST /api/auth/login

Public endpoint. No guards applied.

### Request

```json
{
  "email": "user@example.com",
  "name": "John Doe"
}
```

### Response — 201 Created

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com",
    "name": "John Doe"
  }
}
```

### Errors

| Status | Condition |
| ------ | --------- |
| 400 | Invalid email format or missing fields |

---

## GET /api/chats

List authenticated user's chats. Paginated. Respects `PAGINATION_LIMIT` feature flag.

### Headers

```text
Authorization: Bearer <token>
X-Client-Type: web | mobile | desktop      (optional, defaults to "web")
X-Firebase-AppCheck: <token>                (required in production)
```

### Query Parameters

| Param | Type | Required | Default | Description |
| ----- | ---- | -------- | ------- | ----------- |
| cursor | string | no | - | Chat ID for cursor-based pagination |
| limit | number | no | PAGINATION_LIMIT flag (20) | Items per page (clamped to 10-100) |

### Response — 200 OK

```json
{
  "data": [
    {
      "id": "chat-uuid-1",
      "title": "Chat about weather",
      "createdAt": "2026-05-05T10:00:00.000Z",
      "updatedAt": "2026-05-05T10:30:00.000Z",
      "messageCount": 12
    },
    {
      "id": "chat-uuid-2",
      "title": "Help with code",
      "createdAt": "2026-05-04T08:00:00.000Z",
      "updatedAt": "2026-05-04T09:15:00.000Z",
      "messageCount": 5
    }
  ],
  "meta": {
    "hasNextPage": true,
    "nextCursor": "chat-uuid-2"
  }
}
```

### Errors

| Status | Condition |
| ------ | --------- |
| 401 | Missing or invalid JWT |
| 403 | App Check verification failed |

---

## GET /api/chats/:chatId/history

Message history for a specific chat. Respects `CHAT_HISTORY_ENABLED` feature flag.

### Path Parameters

| Param | Type | Description |
| ----- | ---- | ----------- |
| chatId | string (uuid) | Chat ID |

### Headers

Same as GET /api/chats.

### Query Parameters

| Param | Type | Required | Default | Description |
| ----- | ---- | -------- | ------- | ----------- |
| cursor | string | no | - | Message ID for cursor-based pagination |
| limit | number | no | 50 | Messages per page |

### Response — 200 OK

When `CHAT_HISTORY_ENABLED = true` (full history, paginated):

```json
{
  "data": [
    {
      "id": "msg-uuid-1",
      "role": "user",
      "content": "What's the weather?",
      "createdAt": "2026-05-05T10:00:00.000Z"
    },
    {
      "id": "msg-uuid-2",
      "role": "assistant",
      "content": "I can help with that! Let me check...",
      "createdAt": "2026-05-05T10:00:01.000Z"
    }
  ],
  "meta": {
    "hasNextPage": true,
    "nextCursor": "msg-uuid-2"
  }
}
```

When `CHAT_HISTORY_ENABLED = false` (last 10 messages only):

```json
{
  "data": [
    { "id": "msg-uuid-91", "role": "user", "content": "...", "createdAt": "..." },
    { "id": "msg-uuid-92", "role": "assistant", "content": "...", "createdAt": "..." }
  ],
  "meta": {
    "hasNextPage": false,
    "nextCursor": null,
    "truncated": true
  }
}
```

### Errors

| Status | Condition |
| ------ | --------- |
| 401 | Missing or invalid JWT |
| 403 | Chat does not belong to authenticated user |
| 404 | Chat not found |

---

## POST /api/chats/:chatId/completion

AI completion. Response format depends on `STREAMING_ENABLED` feature flag. Tool usage depends on `AI_TOOLS_ENABLED` flag.

### Path Parameters

| Param | Type | Description |
| ----- | ---- | ----------- |
| chatId | string (uuid) | Chat ID |

### Headers

Same as GET /api/chats.

### Request

```json
{
  "message": "What's the weather in Istanbul?"
}
```

### Response — STREAMING_ENABLED = true (SSE)

```text
Content-Type: text/event-stream
Cache-Control: no-cache
Connection: keep-alive
```

```text
data: {"type":"thinking","content":"Processing your request..."}

data: {"type":"tool_execution","tool":"getCurrentWeather","params":{"city":"Istanbul"},"result":{"temp":22,"condition":"sunny"}}

data: {"type":"content_delta","content":"The weather in "}

data: {"type":"content_delta","content":"Istanbul is currently "}

data: {"type":"content_delta","content":"22°C and sunny."}

data: {"type":"done","content":"The weather in Istanbul is currently 22°C and sunny.","messageId":"msg-uuid-99"}

```

SSE Event Types:

| Event Type | When | Content |
| ---------- | ---- | ------- |
| thinking | Start of processing | Status message |
| tool_execution | AI_TOOLS_ENABLED=true and tool invoked | Tool name, params, result |
| content_delta | Each text chunk | Partial response text |
| done | Stream complete | Full assembled response + saved messageId |

### Response — STREAMING_ENABLED = false (JSON)

200 OK:

```json
{
  "message": {
    "id": "msg-uuid-99",
    "role": "assistant",
    "content": "The weather in Istanbul is currently 22°C and sunny.",
    "createdAt": "2026-05-05T10:00:02.000Z"
  },
  "toolExecutions": [
    {
      "tool": "getCurrentWeather",
      "params": { "city": "Istanbul" },
      "result": { "temp": 22, "condition": "sunny" }
    }
  ]
}
```

Note: `toolExecutions` array is empty when `AI_TOOLS_ENABLED = false`.

### Errors

| Status | Condition |
| ------ | --------- |
| 400 | Missing or empty message field |
| 401 | Missing or invalid JWT |
| 403 | Chat does not belong to authenticated user |
| 404 | Chat not found |
| 429 | Rate limit exceeded (if rate limiting enabled) |
| 500 | AI provider error |

---

## Error Response Format

All errors follow this consistent structure:

```json
{
  "statusCode": 403,
  "error": "Forbidden",
  "message": "You do not have access to this chat",
  "timestamp": "2026-05-05T10:00:00.000Z",
  "path": "/api/chats/chat-uuid-1/history"
}
```
