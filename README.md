# FlowBoard

**A real-time collaborative whiteboard and team workspace platform.** Infinite Konva canvas, low-latency Socket.IO multiplayer, role-based workspaces, threaded chat, file management, and a unified end-to-end TypeScript architecture.

---

## 1. Project Overview & Features

FlowBoard combines an infinite real-time whiteboard with structured team collaboration:

- **Authentication & Sessions**: Email/password registration and login, Google & GitHub OAuth 2.0, email verification, password reset, rotating `httpOnly` refresh tokens with reuse/theft detection, and active session revocation.
- **Workspaces & RBAC**: 5-tier role hierarchy (`OWNER` > `ADMIN` > `EDITOR` > `VIEWER` > `GUEST`), visibility modes (`PRIVATE`, `PUBLIC`, `INVITE_ONLY`), 8-character join codes, invite links, pin/favorite/archive flags, ownership transfer, and 30-day soft-delete trash.
- **Infinite Whiteboard**: 60 fps pan/zoom (`10%`–`400%`), 15 object types (`STICKY`, `TEXT`, `RECT`, `ELLIPSE`, `DIAMOND`, `TRIANGLE`, `LINE`, `ARROW`, `CONNECTOR`, `PEN`, `HIGHLIGHTER`, `FRAME`, `IMAGE`, `TABLE`, `EMOJI`), marquee & Shift multi-select, Konva `Transformer` resize/rotate, context menu (`Duplicate`, `Bring to front`, `Send to back`, `Lock/Unlock`, `Delete`), layers panel, 100-step undo/redo, 6 starter templates (`blank`, `brainstorm`, `retro`, `flowchart`, `kanban`, `mindmap`), version snapshots (up to 50 kept), and PNG/JSON export.
- **Real-Time Collaboration**: Room-based Socket.IO presence, live collaborator cursors (`30 Hz`), live selection outlines, unpersisted mid-drag previews (`30 Hz`), property-level last-writer-wins object sync, and delete tombstones.
- **Board Comments & Workspace Chat**: Canvas-pinned comment threads with replies and resolve/reopen state; workspace chat with 1-level thread replies, `@mentions`, emoji reactions, pinned messages, and typing indicators.
- **Files, Notifications & Global Search**: Nested folders with cycle detection, Cloudinary direct signed uploads, user-scoped notification inbox with live pushes, activity log feed, and `Cmd/Ctrl+K` workspace-scoped search.

---

## 2. Tech Stack & Why Each Piece Is Used

| Layer | Technology | Why It Is Used |
|---|---|---|
| Monorepo | **pnpm workspaces** | Fast, strict dependency resolution and shared local packages (`@flowboard/shared`) without build-tool bloat. |
| Shared Contracts | **TypeScript + Zod** | Single source of truth for DTOs, validation schemas, RBAC permissions, constants, and typed Socket.IO maps. |
| Frontend Framework | **Next.js 15 (App Router) + React 19** | Static marketing pages, route-grouped app shell, and `next/dynamic` (`ssr: false`) isolation so Konva never bloats non-board bundles. |
| Styling & UI | **Tailwind CSS v4 + Radix UI + Lucide + Framer Motion** | Semantic light/dark CSS tokens, accessible dialog/menu/popover primitives, crisp icons, and reduced-motion-safe transitions. |
| Whiteboard Engine | **Konva + `react-konva`** | Hardware-accelerated 2D canvas with layered rendering (`grid` -> `objects` -> `cursors`), hit-testing, and built-in `Transformer` controls. |
| Client State | **Zustand + TanStack Query** | High-frequency canvas/presence mutations stay in Zustand at 60 fps outside React Query's server cache. |
| HTTP & Realtime Client | **Axios + `socket.io-client`** | Centralized `services/api` interceptor handles bearer injection, 401 single-flight token refresh, and `{ success, data, message }` unwrapping. |
| Backend Runtime | **Node.js (>=20) + Express 5** | Clean async error forwarding to a single centralized error handler; `helmet`, `cors`, `cookie-parser`, and tiered rate limiting. |
| Realtime Server | **Socket.IO + `@socket.io/redis-adapter`** | Typed rooms (`user:<id>`, `ws:<id>`, `board:<id>`), volatile high-frequency cursor/drag streams, and horizontal pub/sub scaling. |
| Database & ORM | **PostgreSQL (Neon / `embedded-postgres`) + Prisma** | Strongly typed relational schema, atomic transactions for canvas ops/ownership transfers, and zero-install local Postgres for dev. |
| Cache / Presence | **Redis (`ioredis` / Upstash) + in-memory fallback** | Stores ephemeral board presence hashes, online TTLs, and version-snapshot locks; falls back cleanly to memory in single-node dev. |
| Media & Email | **Cloudinary + Nodemailer** | Direct client-to-Cloudinary signed uploads (zero file bytes through API) and SMTP mail with console logging fallback in dev. |

---

## 3. Final Folder Structure

```text
FlowBoard/
├── .prettierrc.json                  # Shared code formatting rules
├── .prettierignore                   # Build/artifact exclusions for Prettier
├── package.json                      # Root scripts (dev, build, lint, typecheck)
├── pnpm-workspace.yaml               # Workspace package graph and build allow-list
├── render.yaml                       # Render deployment blueprint for apps/api
├── README.md                         # Single comprehensive project documentation
│
├── packages/
│   └── shared/
│       └── src/
│           ├── index.ts              # Barrel export for all shared modules
│           ├── constants/index.ts    # Roles, limits, templates, sticky colors, tuning, zoom
│           ├── permissions/index.ts  # Role weights, permission matrix, RBAC helpers
│           ├── schemas/index.ts      # Zod validation schemas shared by API and web
│           ├── socket/index.ts       # Typed Socket.IO maps + SOCKET_EVENTS_CATALOG
│           └── types/index.ts        # Serialized DTOs and ApiResponse<T> envelopes
│
├── apps/
│   ├── api/
│   │   ├── .env.example              # Backend environment variable template
│   │   ├── prisma/
│   │   │   ├── schema.prisma         # 17 PostgreSQL models and enums
│   │   │   ├── seed.ts               # Idempotent demo workspace/users/boards seed
│   │   │   └── migrations/           # Initial SQL schema migration
│   │   ├── scripts/
│   │   │   ├── local-postgres.ts     # Embedded local PostgreSQL runner (:5432)
│   │   │   └── smoke/                # End-to-end auth, domain, and realtime smoke tests
│   │   └── src/
│   │       ├── server.ts             # HTTP + Socket.IO boot, cleanup job, graceful shutdown
│   │       ├── app.ts                # Express 5 middleware, /healthz, /readyz, /api/v1 mount
│   │       ├── config/
│   │       │   ├── constants.ts      # Security, TTL, body-limit, and rate-limit constants
│   │       │   └── env.ts            # Zod-validated environment configuration & feature flags
│   │       ├── middleware/
│   │       │   ├── auth.ts           # Bearer JWT verification + optionalUserId helper
│   │       │   ├── error-handler.ts  # Central { success: false, data: null, message, error } handler
│   │       │   ├── rate-limit.ts     # Global, auth, and upload rate limiters
│   │       │   ├── rbac.ts           # Workspace and board RBAC guards
│   │       │   └── validate.ts       # Zod request body/query/params validation
│   │       ├── routes/               # Express routers binding middleware -> controllers
│   │       ├── controllers/          # HTTP layer calling services & returning sendSuccess()
│   │       ├── services/
│   │       │   ├── auth/             # Credential auth, refresh rotation, Google/GitHub OAuth
│   │       │   ├── boards/           # Board lifecycle, canvas objects LWW sync, templates
│   │       │   ├── collaboration/    # Chat, board comments, notifications, activity log
│   │       │   ├── files/            # Folder tree + Cloudinary asset metadata
│   │       │   ├── users/            # Profile/account management and global search
│   │       │   └── workspaces/       # Workspace CRUD/invites and member role management
│   │       ├── sockets/
│   │       │   ├── gateway.ts        # Socket.IO server setup, JWT handshake, Redis adapter
│   │       │   ├── board.handlers.ts # Board join/leave, cursor, selection, objects:op/drag
│   │       │   ├── chat.handlers.ts  # Workspace join/leave, chat:send, chat:typing
│   │       │   ├── domain-events.ts  # DomainEventEmitter -> Socket.IO room bridge
│   │       │   ├── presence.ts       # KV-backed user online and board presence state
│   │       │   └── room-access.ts    # Shared socket room membership/board authorization
│   │       ├── utils/                # prisma, redis, jwt, tokens, mailer, cloudinary, cleanup, errors, events, logger, serializers, response
│   │       └── types/express.d.ts    # Express.Request userId and membership augmentation
│   │
│   └── web/
│       ├── .env.example              # Frontend environment variable template
│       ├── next.config.ts            # Image remotePatterns + Konva `canvas` webpack stub
│       ├── vercel.json               # Monorepo Vercel build configuration
│       ├── public/logo.svg           # Brand SVG asset
│       └── src/
│           ├── app/                  # Next.js App Router pages ((marketing), (auth), (app), invite)
│           ├── services/
│           │   ├── api/              # Axios client + 10 domain API modules (single HTTP layer)
│           │   └── socket/client.ts  # Lazy Socket.IO singleton with token refresh on error
│           ├── stores/               # Zustand stores (auth, board, presence, ui)
│           ├── hooks/                # React Query hooks, board socket/shortcuts, chat/comments
│           ├── components/
│           │   ├── auth/             # AuthShell, FormField, OAuthButtons, PasswordInput
│           │   ├── board/            # CanvasStage, useCanvasTools, BoardToolbar, StylePopover, objects/, GridLayer, CursorsLayer, CommentsLayer, LayersPanel, SelectionMenu, TextEditOverlay, VersionHistoryPanel, ExportMenu, PresenceBar
│           │   ├── chat/             # Composer (@mentions), MessageItem, ThreadPanel
│           │   ├── common/           # Logo, ThemeToggle, ThemeColorPicker, RouteErrorView/Loading
│           │   ├── dashboard/        # Sidebar, Topbar, CommandPalette, WorkspaceCard, dialogs
│           │   ├── files/            # FolderTile, FileAssetTile, CreateFolderDialog
│           │   ├── marketing/        # Hero, MeshGradient, Features, Stats, Pricing, FAQ, Footer
│           │   ├── settings/         # Modular tabs: Preferences, Password, Sessions, OAuth, DangerZone
│           │   ├── ui/               # Customized Radix/shadcn UI primitives
│           │   └── workspace/        # WorkspaceHeader, WorkspaceNav, BoardCard, InvitePanel, MemberRow
│           ├── styles/globals.css    # Tailwind v4 tokens, light/dark themes, reduced-motion rules
│           └── utils/                # cn, timeAgo, formatBytes, throttle, board-geometry, board-ops, download, image-picker
```

---

## 4. Architecture & Real-Time Drawing Flow

```text
Next.js Web (apps/web) ──HTTPS REST (/api/v1)──▶ Express Controllers ──▶ Services ──▶ PostgreSQL (Prisma)
        ▲                                                                    │
        │                                                            DomainEventEmitter
        │                                                                    ▼
        └────────────── WSS (Socket.IO) ──────────────▶ Socket Gateway ◀── Redis Pub/Sub & Presence
```

### How Drawing on the Whiteboard Syncs Live
1. **User input**: Pointer events inside `CanvasStage` (`apps/web/src/components/board/canvas-stage.tsx`) are handled by `useCanvasTools` (`use-canvas-tools.ts`) according to the active `BoardTool` (`RECT`, `PEN`, `STICKY`, `select`, etc.).
2. **Optimistic local commit**: On pointer-up (or drag/transform end), `sendOps(ops)` in `useBoardSocket` calls `boardStore.commit(ops)` (`stores/board-store.ts`), immediately updating `objects` via `applyOpsToMap` and pushing the inverse op (`invertOps`) onto the 100-entry undo stack.
3. **Wire transmission**: `useBoardSocket` emits `objects:op` with `{ boardId, ops }`, while mid-drag movements emit volatile `objects:drag` and pointer movements emit throttled (`30 Hz`) volatile `cursor:move`.
4. **Server validation & persistence**: `board.handlers.ts` validates `boardOpsSchema`, verifies room membership and `can(role, "canvas.edit")`, and calls `applyOps()` (`services/boards/objects.service.ts`), which atomically writes creates/updates/tombstone-deletes/reorders inside a Prisma transaction and triggers a debounced (`2 min`) `BoardVersion` snapshot.
5. **Broadcast to peers**: The server broadcasts `objects:applied` (plus `serverTime`) to all other sockets in `board:<boardId>`.
6. **Remote merge**: Peers receive `objects:applied` and call `boardStore.applyRemote(ops)`, which merges property-level patches without polluting their local undo history and clears any active `presenceStore` mid-drag preview for that object.

---

## 5. Setup & Installation

### Prerequisites
- **Node.js** `>= 20`
- **pnpm** (`11.10.0` pinned in `package.json`)

### Installation & Configuration
```bash
# 1. Install all workspace dependencies
pnpm install

# 2. Build shared package
pnpm --filter @flowboard/shared build

# 3. Copy environment templates
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

### Environment Variables

#### Backend (`apps/api/.env`)
| Variable | Required | Description |
|---|---|---|
| `NODE_ENV` | No | `development` \| `test` \| `production` (default `development`) |
| `PORT` | No | API port (default `4000`) |
| `API_URL` | No | Public API base URL (default `http://localhost:4000`) |
| `WEB_URL` | No | Frontend CORS origin & redirect base (default `http://localhost:3000`) |
| `DATABASE_URL` | **Yes** | PostgreSQL connection string (pooled in prod) |
| `DIRECT_URL` | Prod | Direct non-pooled Postgres URL for Prisma migrations |
| `REDIS_URL` | No | Upstash `rediss://` URL (falls back to in-memory KV when unset) |
| `JWT_ACCESS_SECRET` | **Yes** | >=32-char secret for 15-minute access JWTs |
| `JWT_REFRESH_SECRET` | **Yes** | >=32-char secret for refresh token configuration |
| `COOKIE_DOMAIN` | No | Optional cookie domain when web & API share a parent domain |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | No | Enables Google OAuth |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | No | Enables GitHub OAuth |
| `CLOUDINARY_CLOUD_NAME` / `API_KEY` / `API_SECRET` | No | Enables signed file/avatar/canvas image uploads |
| `SMTP_HOST` / `PORT` / `USER` / `PASS` / `FROM` | No | Enables real email delivery (logs to console when unset) |

#### Frontend (`apps/web/.env.local`)
| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_URL` | Base URL of Express API (e.g. `http://localhost:4000`) |
| `NEXT_PUBLIC_SOCKET_URL` | Socket.IO server URL (usually same as API URL) |
| `NEXT_PUBLIC_APP_URL` | Public URL of Next.js app (e.g. `http://localhost:3000`) |

### Running Locally (Development)
```bash
# Terminal 1: boot embedded local PostgreSQL on :5432
pnpm --filter @flowboard/api db:local

# Terminal 2 (first time only): push schema & seed demo data
pnpm --filter @flowboard/api db:push
pnpm --filter @flowboard/api db:seed

# Terminal 2: start API (:4000) and Web (:3000) concurrently
pnpm dev
```
Demo account created by `seed.ts`: `demo@flowboard.app` / `FlowBoard!Demo1`.

### Running in Production
```bash
pnpm build
pnpm --filter @flowboard/api db:deploy
pnpm --filter @flowboard/api start
pnpm --filter @flowboard/web start
```

---

## 6. REST API Specification

All API routes are mounted under `/api/v1` (plus `/healthz` and `/readyz` at root). Every endpoint returns a standardized envelope:

- **Success**: `{ "success": true, "data": <T>, "message": "OK" }`
- **Error**: `{ "success": false, "data": null, "message": "...", "error": { "code": "...", "message": "...", "details?": ... } }`

| Method | Endpoint | Purpose | Request Body / Query | Response `data` Example |
|---|---|---|---|---|
| `GET` | `/healthz` | Liveness probe | — | `{ "ok": true, "uptime": 12.4 }` |
| `GET` | `/readyz` | DB & Redis readiness probe | — | `{ "ok": true }` |
| `POST` | `/api/v1/auth/register` | Register user & issue tokens | `{ name, email, password }` | `{ "user": {...}, "accessToken": "..." }` |
| `POST` | `/api/v1/auth/login` | Sign in with email/password | `{ email, password }` | `{ "user": {...}, "accessToken": "..." }` |
| `POST` | `/api/v1/auth/refresh` | Rotate `fb_refresh` cookie & issue JWT | Cookie `fb_refresh` | `{ "user": {...}, "accessToken": "..." }` |
| `POST` | `/api/v1/auth/logout` | Revoke current refresh token | Cookie `fb_refresh` | `{ "ok": true }` |
| `POST` | `/api/v1/auth/verify-email` | Verify email address | `{ token }` | `{ "ok": true }` |
| `POST` | `/api/v1/auth/resend-verification` | Resend verification email (auth) | — | `{ "ok": true }` |
| `POST` | `/api/v1/auth/forgot-password` | Request password reset email | `{ email }` | `{ "ok": true }` |
| `POST` | `/api/v1/auth/reset-password` | Reset password & revoke sessions | `{ token, password }` | `{ "ok": true }` |
| `GET` | `/api/v1/auth/google` / `github` | Start OAuth redirect | `?redirect=/dashboard` | `302` Redirect |
| `GET` | `/api/v1/auth/google/callback` / `github/callback` | OAuth callback exchange | `?code=...&state=...` | `302` to `/auth/callback` |
| `GET` | `/api/v1/auth/sessions` | List active device sessions | — | `{ "sessions": [{ "id", "current", ... }] }` |
| `DELETE` | `/api/v1/auth/sessions/:sessionId` | Revoke one session | — | `{ "ok": true }` |
| `DELETE` | `/api/v1/auth/sessions` | Revoke all other sessions | — | `{ "ok": true }` |
| `GET` | `/api/v1/users/me` | Get profile + user stats | — | `{ "user": {...}, "stats": {...} }` |
| `POST` | `/api/v1/users/me/avatar/sign` | Sign Cloudinary avatar/banner upload | — | `{ "upload": { "signature", ... } }` |
| `PATCH` | `/api/v1/users/me` | Update profile/preferences | `{ name?, bio?, avatarUrl?, bannerUrl?, preferences? }` | `{ "user": {...} }` |
| `PATCH` | `/api/v1/users/me/password` | Change or set password | `{ currentPassword?, newPassword }` | `{ "ok": true }` |
| `GET` | `/api/v1/users/me/oauth` | List linked OAuth accounts | — | `{ "accounts": [{ "provider", "connectedAt" }] }` |
| `DELETE` | `/api/v1/users/me/oauth/:provider` | Unlink OAuth provider | — | `{ "ok": true }` |
| `GET` | `/api/v1/users/me/export` | Export account data JSON | — | `{ "exportedAt", "format", ... }` |
| `DELETE` | `/api/v1/users/me` | Permanently delete account | `{ password? }` | `{ "ok": true }` |
| `GET` | `/api/v1/workspaces/invite/:token` | Public invite preview | — | `{ "workspaceId", "name", "alreadyMember", ... }` |
| `GET` | `/api/v1/workspaces` | List caller's workspaces | `?filter=active\|archived\|trash` | `{ "workspaces": [...] }` |
| `POST` | `/api/v1/workspaces` | Create workspace (as `OWNER`) | `{ name, description?, icon?, themeColor?, visibility? }` | `{ "workspace": {...} }` |
| `POST` | `/api/v1/workspaces/join` | Join workspace via 8-char code | `{ code }` | `{ "workspace": {...} }` |
| `POST` | `/api/v1/workspaces/invite/:token/accept` | Accept invite token | — | `{ "workspace": {...} }` |
| `GET` | `/api/v1/workspaces/:workspaceId` | Get workspace details | — | `{ "workspace": {...} }` |
| `PATCH` | `/api/v1/workspaces/:workspaceId` | Update workspace settings (`ADMIN+`) | `{ name?, description?, themeColor?, visibility?, ... }` | `{ "workspace": {...} }` |
| `DELETE` | `/api/v1/workspaces/:workspaceId` | Soft-delete workspace (`OWNER`) | — | `{ "ok": true }` |
| `POST` | `/api/v1/workspaces/:workspaceId/restore` | Restore trashed workspace (`OWNER`) | — | `{ "ok": true }` |
| `DELETE` | `/api/v1/workspaces/:workspaceId/permanent` | Hard-delete workspace (`OWNER`) | — | `{ "ok": true }` |
| `POST` | `/api/v1/workspaces/:workspaceId/pin` / `favorite` / `archive` | Toggle member workspace flags | — | `{ "pinned": true }` |
| `POST` | `/api/v1/workspaces/:workspaceId/join-code/rotate` | Rotate join code & invite token | — | `{ "joinCode": "...", "inviteToken": "..." }` |
| `GET` | `/api/v1/workspaces/:workspaceId/activity` | Paginated workspace activity log | `?cursor=&limit=` | `{ "items": [...], "nextCursor": null }` |
| `GET` | `/api/v1/workspaces/:workspaceId/members` | List members + online status | — | `{ "members": [...] }` |
| `PATCH` | `/api/v1/workspaces/:workspaceId/members/:targetUserId` | Update member role | `{ role }` | `{ "ok": true }` |
| `DELETE` | `/api/v1/workspaces/:workspaceId/members/:targetUserId` | Remove member or leave workspace | — | `{ "ok": true }` |
| `POST` | `/api/v1/workspaces/:workspaceId/members/transfer-ownership` | Transfer ownership (`OWNER`) | `{ userId }` | `{ "ok": true }` |
| `GET` | `/api/v1/workspaces/:workspaceId/boards` | List workspace boards | `?filter=active\|trash` | `{ "boards": [...] }` |
| `POST` | `/api/v1/workspaces/:workspaceId/boards` | Create board (optionally from template) | `{ title, description?, template? }` | `{ "board": {...} }` |
| `GET` | `/api/v1/boards/:boardId` | Get board metadata + live objects | — | `{ "board": { ..., "objects": [...] } }` |
| `PATCH` | `/api/v1/boards/:boardId` | Rename / update board metadata | `{ title?, description?, background?, ... }` | `{ "board": {...} }` |
| `DELETE` | `/api/v1/boards/:boardId` | Move board to trash | — | `{ "ok": true }` |
| `POST` | `/api/v1/boards/:boardId/restore` | Restore trashed board | — | `{ "ok": true }` |
| `DELETE` | `/api/v1/boards/:boardId/permanent` | Hard-delete board | — | `{ "ok": true }` |
| `POST` | `/api/v1/boards/:boardId/duplicate` | Duplicate board & objects | — | `{ "board": {...} }` |
| `GET` | `/api/v1/boards/:boardId/versions` | List board snapshots | — | `{ "versions": [...] }` |
| `POST` | `/api/v1/boards/:boardId/versions` | Save manual snapshot | `{ label? }` | `{ "ok": true }` |
| `POST` | `/api/v1/boards/:boardId/versions/:versionId/restore` | Restore snapshot | — | `{ "objects": [...] }` |
| `GET` | `/api/v1/boards/:boardId/export` | Export board JSON | — | `{ "format": "flowboard-board/v1", "board": {...} }` |
| `PUT` | `/api/v1/boards/:boardId/objects` | Bulk replace board objects | `{ objects: [...] }` | `{ "objects": [...] }` |
| `GET` | `/api/v1/boards/:boardId/objects` | Fetch live board objects | — | `{ "objects": [...] }` |
| `GET` | `/api/v1/boards/:boardId/comments` | List board comment threads | — | `{ "comments": [...] }` |
| `POST` | `/api/v1/boards/:boardId/comments` | Create comment pin/thread | `{ body, objectId?, x?, y? }` | `{ "comment": {...} }` |
| `PATCH` | `/api/v1/boards/:boardId/comments/:commentId` | Edit comment | `{ body }` | `{ "comment": {...} }` |
| `DELETE` | `/api/v1/boards/:boardId/comments/:commentId` | Delete comment | — | `{ "ok": true }` |
| `POST` | `/api/v1/boards/:boardId/comments/:commentId/resolve` / `unresolve` | Resolve or reopen comment | — | `{ "comment": {...} }` |
| `POST` | `/api/v1/boards/:boardId/comments/:commentId/replies` | Add reply to comment | `{ body }` | `{ "comment": {...} }` |
| `GET` | `/api/v1/workspaces/:workspaceId/messages` | List chat messages / threads / pins | `?cursor=&limit=&parentId=&pinned=` | `{ "items": [...], "nextCursor": null }` |
| `POST` | `/api/v1/workspaces/:workspaceId/messages` | Send message or thread reply | `{ body, parentId?, mentions?, attachments? }` | `{ "message": {...} }` |
| `PATCH` | `/api/v1/workspaces/:workspaceId/messages/:messageId` | Edit chat message | `{ body }` | `{ "message": {...} }` |
| `DELETE` | `/api/v1/workspaces/:workspaceId/messages/:messageId` | Soft-delete message | — | `{ "ok": true }` |
| `POST` | `/api/v1/workspaces/:workspaceId/messages/:messageId/pin` / `unpin` | Pin or unpin message | — | `{ "message": {...} }` |
| `POST` | `/api/v1/workspaces/:workspaceId/messages/:messageId/reactions` | Toggle emoji reaction | `{ emoji }` | `{ "message": {...} }` |
| `GET` | `/api/v1/workspaces/:workspaceId/files` | List folders, files & breadcrumb | `?folderId=` | `{ "folders": [...], "files": [...], "breadcrumb": [...] }` |
| `POST` | `/api/v1/workspaces/:workspaceId/files/sign` | Get Cloudinary signed upload params | `{ filename, mimeType, sizeBytes }` | `{ "upload": {...} }` |
| `POST` | `/api/v1/workspaces/:workspaceId/files` | Confirm uploaded file metadata | `{ name, mimeType, sizeBytes, cloudinaryPublicId, url, ... }` | `{ "file": {...} }` |
| `PATCH` | `/api/v1/workspaces/:workspaceId/files/:fileId` | Rename or move file | `{ name?, folderId? }` | `{ "ok": true }` |
| `DELETE` | `/api/v1/workspaces/:workspaceId/files/:fileId` | Soft-delete file & destroy asset | — | `{ "ok": true }` |
| `POST` | `/api/v1/workspaces/:workspaceId/folders` | Create folder | `{ name, parentId? }` | `{ "folder": {...} }` |
| `PATCH` | `/api/v1/workspaces/:workspaceId/folders/:folderId` | Rename/move folder (cycle-checked) | `{ name?, parentId? }` | `{ "ok": true }` |
| `DELETE` | `/api/v1/workspaces/:workspaceId/folders/:folderId` | Soft-delete folder & child files | — | `{ "ok": true }` |
| `GET` | `/api/v1/notifications` | List notifications | `?cursor=&limit=&unread=` | `{ "items": [...], "nextCursor": null }` |
| `GET` | `/api/v1/notifications/unread-count` | Count unread notifications | — | `{ "count": 3 }` |
| `POST` | `/api/v1/notifications/read-all` | Mark all notifications read | — | `{ "ok": true }` |
| `POST` | `/api/v1/notifications/:notificationId/read` | Mark notification read | — | `{ "ok": true }` |
| `DELETE` | `/api/v1/notifications/:notificationId` | Delete notification | — | `{ "ok": true }` |
| `GET` | `/api/v1/search` | Search workspaces, boards & members | `?q=` | `{ "workspaces": [...], "boards": [...], "members": [...] }` |

---

## 7. Socket.IO Event Reference

Single namespace `/` defined in `packages/shared/src/socket/index.ts`. Clients connect with `auth: { token: <accessToken> }`.

| Event Name | Direction | Payload | Purpose |
|---|---|---|---|
| `workspace:join` | Client -> Server | `{ workspaceId }` + `ack(JoinAck)` | Join `ws:<id>` room after membership check |
| `workspace:leave` | Client -> Server | `{ workspaceId }` | Leave workspace room and broadcast `presence:leave` |
| `board:join` | Client -> Server | `{ boardId }` + `ack(JoinAck)` | Join `board:<id>` room and receive current board presence |
| `board:leave` | Client -> Server | `{ boardId }` | Leave board room and remove socket presence |
| `cursor:move` | Client -> Server | `{ boardId, x, y }` | Throttled (`30 Hz`), volatile pointer broadcast |
| `selection:change` | Client -> Server | `{ boardId, objectIds }` | Update presence selection and notify peers |
| `objects:op` | Client -> Server | `{ boardId, ops }` + `ack({ ok, error? })` | Validate RBAC, persist ops atomically, broadcast to peers |
| `objects:drag` | Client -> Server | `{ boardId, id, x, y, rotation? }` | Volatile mid-drag position/rotation preview |
| `chat:send` | Client -> Server | `{ workspaceId, body, parentId?, mentions?, attachments? }` + `ack` | Persist and broadcast workspace chat message |
| `chat:typing` | Client -> Server | `{ workspaceId, isTyping }` | Volatile typing indicator in workspace chat |
| `presence:state` | Server -> Client | `{ room, presence }` | Room presence snapshot |
| `presence:join` | Server -> Client | `{ room, user }` | Notify peers when a collaborator enters a room |
| `presence:leave` | Server -> Client | `{ room, userId }` | Notify peers when a collaborator leaves all sockets |
| `cursor:update` | Server -> Client | `{ boardId, userId, x, y }` | Render remote collaborator cursor |
| `selection:update` | Server -> Client | `{ boardId, userId, objectIds }` | Update remote collaborator selection state |
| `objects:applied` | Server -> Client | `{ boardId, userId, ops, serverTime }` | Apply remote canvas ops without touching local undo history |
| `objects:drag` | Server -> Client | `{ boardId, userId, id, x, y, rotation? }` | Render live remote drag transform before commit |
| `board:meta` | Server -> Client | `{ boardId, title?, background?, deleted? }` | Sync board rename, background, or deletion |
| `chat:new` | Server -> Client | `ChatMessageInfo` | Deliver new chat message or thread reply |
| `chat:updated` | Server -> Client | `ChatMessageInfo` | Sync message edit, pin, or reaction change |
| `chat:deleted` | Server -> Client | `{ workspaceId, messageId, parentId }` | Remove deleted message from UI |
| `chat:typing` | Server -> Client | `{ workspaceId, user, isTyping }` | Display typing indicator |
| `comment:new` | Server -> Client | `CommentInfo` | Show newly created board comment pin |
| `comment:updated` | Server -> Client | `CommentInfo` | Sync comment edits, replies, or resolve state |
| `comment:deleted` | Server -> Client | `{ boardId, commentId }` | Remove deleted board comment pin |
| `notification:new` | Server -> Client | `NotificationInfo` | Push real-time notification to `user:<id>` |
| `activity:new` | Server -> Client | `ActivityEntry` | Push workspace activity event to `ws:<id>` |

---

## 8. Key Modules & Functions Explained

- **Canvas Drawing & Tools** (`apps/web/src/components/board/canvas-stage.tsx`, `use-canvas-tools.ts`, `objects/board-object-node.tsx`, `objects/line-like-node.tsx`): `CanvasStage` renders 3 Konva layers (`GridLayer`, `BoardObjectNode`s + `Transformer`, and `CursorsLayer`). `useCanvasTools` implements pointer-down/move/up tool strategies (marquee selection, shape drag-draw, 2-point connectors/arrows, distance-filtered freehand strokes, click-place stickies/tables/emojis, and wheel zoom around the pointer).
- **Undo / Redo & Optimistic Ops** (`apps/web/src/stores/board-store.ts`, `apps/web/src/utils/board-ops.ts`): `useBoardStore.commit(ops)` computes `invertOps(objects, ops)` and applies `applyOpsToMap(objects, ops)` up to 100 history steps (`past`/`future`). Remote `applyRemote(ops)` updates `objects` without altering local undo history.
- **Realtime Sync & Conflict Resolution** (`apps/api/src/sockets/board.handlers.ts`, `apps/api/src/services/boards/objects.service.ts`): `applyOps` runs inside `prisma.$transaction`, enforces cross-board ID isolation, performs property-level `data` merges for last-writer-wins concurrency, tombstones deletes (`deletedAt`), and schedules debounced `BoardVersion` snapshots via KV lock `versionlock:<boardId>`.
- **Room Join/Leave & Presence** (`apps/api/src/sockets/gateway.ts`, `presence.ts`, `room-access.ts`): Verifies JWT on handshake, joins `user:<id>`, refreshes online TTL on heartbeats, tracks multi-tab socket lists per board in `presence:board:<id>`, and emits `presence:leave` only when a user's last socket disconnects.
- **Authentication & Theft Detection** (`apps/api/src/services/auth/auth.service.ts`, `oauth.service.ts`, `apps/web/src/services/api/client.ts`): Issues 15-minute access JWTs (stored strictly in Zustand memory) and 30-day rotated `httpOnly` refresh tokens (stored SHA-256 hashed). Reusing a revoked refresh token revokes every active session for that user. Axios intercepts `401` responses with a single-flight `refreshSession()` lock.
- **Centralized Frontend API Layer** (`apps/web/src/services/api/*.ts`): Isolates all HTTP endpoints and response unwrapping from React components and hooks.

---

## 9. Database Models (`apps/api/prisma/schema.prisma`)

- **Identity**: `User` (`email`, `passwordHash?`, `preferences`), `OAuthAccount` (`GOOGLE` | `GITHUB`), `RefreshToken` (device metadata + rotation chain), `AuthToken` (`EMAIL_VERIFY` | `PASSWORD_RESET`).
- **Workspaces**: `Workspace` (`slug`, `joinCode`, `inviteToken`, `visibility`, `deletedAt`), `WorkspaceMember` (`role`, `pinnedAt`, `favoritedAt`, `archivedAt`, `lastVisitedAt`).
- **Canvas**: `Board` (`background` JSON, `lastEditedAt`, `deletedAt`), `BoardObject` (client ID, `type`, transform, `zIndex`, `data` JSON, `deletedAt` tombstone), `BoardVersion` (full JSON snapshot, up to 50 retained).
- **Collaboration**: `Comment` & `CommentReply`, `ChatMessage` (self-referencing 1-level `parentId` threads, `mentions`, `attachments`, `pinnedAt`) & `Reaction` (unique per user+message+emoji).
- **Files & Feeds**: `FileFolder` (self-referencing folder tree) & `FileAsset` (Cloudinary public ID + URL), `Notification`, `ActivityLog`.

---

## 10. Step-by-Step Build Architecture

1. **Monorepo & Shared Contracts**: Initialize pnpm workspaces and `@flowboard/shared` with Zod schemas, RBAC permission matrix, constants, and typed Socket.IO maps.
2. **Database & Seed**: Define the 17 Prisma models in PostgreSQL, add initial migration, and create `seed.ts` + embedded local Postgres runner.
3. **Backend Core**: Configure Zod env validation, logger, Prisma/Redis clients, centralized `ApiError` + `errorHandler`, and rate limiters.
4. **Auth & Domain Modules**: Implement `routes -> middleware -> controllers -> services` across auth, OAuth, users, workspaces, members, boards, comments, chat, files, notifications, and search.
5. **Realtime Gateway**: Wire Socket.IO with JWT auth, optional Redis adapter, KV presence, board/chat socket handlers, and `DomainEvents` bridges for REST-triggered broadcasts.
6. **Frontend Shell & State**: Build Next.js App Router layouts, theme tokens, centralized `services/api`, Zustand stores, and TanStack Query hooks.
7. **Whiteboard & Collaboration UI**: Build the dynamic no-SSR Konva `CanvasStage`, tools/shortcuts, live cursors/presence, comments overlay, workspace chat/files/members, and marketing/auth pages.

---

## 11. Deployment

- **PostgreSQL (Neon)**: Create a project, set pooled `DATABASE_URL` and non-pooled `DIRECT_URL`, and apply migrations with `pnpm --filter @flowboard/api db:deploy`.
- **Redis (Upstash)**: Provision Redis and set `REDIS_URL` (`rediss://...`) for multi-instance Socket.IO pub/sub and presence.
- **Backend (Render)**: Deploy via `render.yaml` (`buildCommand` builds `@flowboard/shared` and `@flowboard/api`; `preDeployCommand` runs `db:deploy`; health check `/readyz`). Set `NODE_ENV=production`, `WEB_URL`, `API_URL`, JWT secrets, and optional OAuth/Cloudinary/SMTP keys.
- **Frontend (Vercel)**: Import `apps/web` (`vercel.json` builds from monorepo root) and set `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SOCKET_URL`, and `NEXT_PUBLIC_APP_URL`.
- **Cross-site Auth**: Ensure `WEB_URL` matches the Vercel domain exactly so CORS credentials and `SameSite=None; Secure` refresh cookies work across Vercel and Render.

---

## 12. Future Improvements

- Wire UI controls for the existing backend endpoints `POST /workspaces/:id/restore`, `DELETE /workspaces/:id/permanent`, `GET /workspaces/:id/activity`, and `POST /auth/resend-verification`.
- Add SVG/PDF board export alongside PNG and JSON.
- Add endpoint-aware connector routing (snapping `CONNECTOR` endpoints dynamically when attached shapes move).
- Add ESLint + Prettier checks directly in root CI scripts across `apps/api` and `packages/shared`.
- Add automated unit and integration test suites (Vitest / Playwright) alongside the existing API smoke scripts.
