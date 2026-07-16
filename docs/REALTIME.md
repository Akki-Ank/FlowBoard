# FlowBoard — Realtime Architecture (Socket.IO)

## Connection & auth

- Single namespace `/`. Client connects with `auth: { token: <accessToken> }`.
- Middleware verifies the JWT; on expiry mid-session the client refreshes via REST and reconnects (Socket.IO auto-reconnect with backoff, max 10 attempts).
- Heartbeat: Socket.IO ping/pong (25s interval, 20s timeout). A missed pong drops the socket; presence cleanup runs on `disconnect`.
- Horizontal scale: `@socket.io/redis-adapter` on Upstash pub/sub (enabled when `REDIS_URL` is set).

## Rooms

| Room | Joined when | Carries |
|------|-------------|---------|
| `user:{userId}` | on connect | notifications, cross-device sync |
| `ws:{workspaceId}` | client emits `workspace:join` (RBAC-checked) | chat, presence, activity, board list changes |
| `board:{boardId}` | client emits `board:join` (RBAC-checked) | cursors, selections, object ops, comments |

## Event map (typed in `@flowboard/shared`)

### Client → Server
| Event | Payload | Notes |
|-------|---------|-------|
| `workspace:join` / `workspace:leave` | `{ workspaceId }` | ack `{ ok, presence[] }` |
| `board:join` / `board:leave` | `{ boardId }` | ack includes current presence + selections |
| `cursor:move` | `{ boardId, x, y }` | throttled client-side to 30/s; volatile |
| `selection:change` | `{ boardId, objectIds[] }` | |
| `objects:op` | `{ boardId, ops: Op[] }` | Op = create/update/delete/reorder (batched) |
| `chat:send` | `{ workspaceId, body, parentId?, mentions?, attachments? }` | ack with saved message |
| `chat:typing` | `{ workspaceId, isTyping }` | volatile |
| `comment:*` | create/reply/resolve payloads | persisted then broadcast |

### Server → Client
| Event | Payload |
|-------|---------|
| `presence:state` / `presence:join` / `presence:leave` | `{ user: {id,name,avatarUrl,color}, boardId? }` |
| `cursor:update` | `{ userId, x, y }` (volatile) |
| `selection:update` | `{ userId, objectIds[] }` |
| `objects:applied` | `{ boardId, ops[], serverTime }` — echoed to others in room |
| `board:meta` | title/background changes |
| `chat:new` / `chat:updated` / `chat:deleted` / `chat:reaction` / `chat:typing` | message payloads |
| `comment:new` / `comment:updated` | |
| `notification:new` | to `user:{id}` room |
| `activity:new` | to `ws:{id}` room |

## Object sync & conflict resolution

Ops are the unit of sync:

```ts
type Op =
  | { kind: "create"; object: BoardObject }
  | { kind: "update"; id: string; patch: Partial<BoardObject> }  // partial = property-level LWW
  | { kind: "delete"; id: string }
  | { kind: "reorder"; id: string; zIndex: number };
```

1. Client applies op optimistically to `boardStore` and emits `objects:op` (drag streams are throttled; only the final position is persisted, intermediates are volatile broadcasts).
2. Server validates RBAC + payload, stamps `updatedAt = now()`, upserts into `BoardObject`, broadcasts `objects:applied` to everyone else in `board:{id}`.
3. **Conflict rule — last-writer-wins per property:** the server is the ordering authority (single timeline per board). Remote patches merge by object id; a locally-selected object being dragged ignores remote transform patches until pointer-up (drag ownership), then reconciles.
4. **Deletes** write tombstones (`deletedAt`) so a late `update` for a deleted object is dropped, and undo of a delete restores the same row.
5. **Reconnect:** client re-emits `board:join`; ack returns full presence; client refetches `GET /boards/:id` and rebases (server state wins; pending local ops in the outbox are re-emitted after).

## Presence

- Redis hash `presence:board:{boardId}` → `{ userId: { name, color, socketId, joinedAt } }` with a per-user TTL key refreshed on heartbeat; workspace presence mirrors it.
- Each user gets a deterministic cursor color: `hsl(hash(userId) % 360, 70%, 55%)`.
- On disconnect, entries are removed and `presence:leave` is broadcast; stale entries expire via TTL (covers crashed servers).

## Performance rules

- `cursor:move` and `chat:typing` use `socket.volatile` (skippable under backpressure).
- Object drag intermediates broadcast volatile, unpersisted; persistence only on op commit.
- Server batches DB writes per `objects:op` message in one transaction.
- Board autosave version snapshot: max once per 2 minutes per dirty board (Redis debounce key).
