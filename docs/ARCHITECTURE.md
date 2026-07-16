# FlowBoard — System Architecture

## 1. Topology

```
┌──────────────┐   HTTPS (REST, JSON)    ┌──────────────────┐
│  Next.js web │ ──────────────────────▶ │  Express API      │
│  (Vercel)    │ ◀────────────────────── │  (Render)         │
│              │   WSS (Socket.IO)       │                   │
└──────┬───────┘                         └───┬───────┬───────┘
       │ static/ISR                          │       │
       ▼                                     ▼       ▼
  Vercel Edge                     PostgreSQL       Redis
                                   (Neon)         (Upstash)
                                                 pub/sub, presence,
                                                 rate-limit counters
                                       │
                                       ▼
                                  Cloudinary (media)
```

- **Web** is a Next.js App Router app. Marketing pages are static; the app shell (`/dashboard`, `/w/[slug]`, `/b/[boardId]`) is client-rendered behind auth.
- **API** is a single Express + Socket.IO Node process (horizontally scalable: Socket.IO uses the Redis adapter so rooms span instances).
- **Auth** is stateless-access/stateful-refresh JWT (see §5).

## 2. Monorepo

pnpm workspaces. `packages/shared` is the single source of truth for types, Zod schemas, socket event names, permission logic, and constants — imported by both apps so client and server can never drift.

```
apps/
  web/
    src/
      app/                # App Router routes
        (marketing)/      # landing, pricing-anchored sections
        (auth)/           # login, register, forgot/reset password, verify email
        (app)/            # authenticated shell: dashboard, workspace, board, profile, settings
      components/
        ui/               # shadcn/ui primitives (customized)
        marketing/        # hero, mesh gradient, marquee, pricing, faq...
        dashboard/        # workspace cards, sidebar, command palette...
        board/            # canvas, toolbars, layers, cursors...
        chat/  files/  common/
      hooks/              # useAuth, useSocket, useBoardShortcuts...
      lib/                # api client, query client, socket client, utils
      stores/             # Zustand: auth, board, presence, ui
      styles/
  api/
    src/
      config/             # env parsing (Zod), constants
      lib/                # prisma, redis, cloudinary, jwt, mailer, logger
      middleware/         # auth, rbac, validate, rateLimit, errorHandler
      modules/            # feature modules: routes + controller + service
        auth/  users/  workspaces/  members/  boards/  objects/
        chat/  comments/  files/  notifications/  activity/  search/
      sockets/            # gateway, presence, board sync, chat handlers
      app.ts  server.ts
    prisma/
packages/
  shared/
    src/
      types/  schemas/  constants/  permissions/
```

## 3. Backend layering

`route → validate(zod) → auth → rbac → controller → service → prisma/redis`

- **Routes** declare paths, middleware chain, and bind controllers.
- **Controllers** translate HTTP ⇄ service calls; no business logic.
- **Services** own business logic and transactions; the only layer touching Prisma.
- **Errors** are thrown as `ApiError(status, code, message)` and normalized by a single error middleware to `{ error: { code, message, details? } }`.

## 4. Frontend state management

| Concern | Tool | Why |
|---------|------|-----|
| Server data (workspaces, boards, messages…) | TanStack Query | caching, invalidation, optimistic updates |
| Auth session (user + access token) | Zustand `authStore` | token lives in memory, never localStorage |
| Canvas document (objects, selection, history) | Zustand `boardStore` (with shallow selectors) | 60fps updates outside React Query's cache |
| Presence (cursors, online users) | Zustand `presenceStore` | high-frequency ephemeral data |
| UI (theme, dialogs, sidebar) | Zustand `uiStore` + next-themes | trivial local state |

Realtime flow: socket event → store mutation → Konva re-render (subscribed component slices only). Local edits apply optimistically to `boardStore`, emit to socket, and are persisted by the server; incoming remote ops are merged by `objectId` + `updatedAt` last-writer-wins.

## 5. Authentication design

1. Register/login (or OAuth callback) → API sets `fb_refresh` httpOnly `Secure` `SameSite=Lax` cookie (30d, rotated) and returns `{ user, accessToken }` (15 min JWT).
2. Web keeps `accessToken` in memory (Zustand); axios interceptor attaches `Authorization: Bearer`.
3. On 401 or app boot, web calls `POST /auth/refresh` (cookie) → new access token + rotated refresh token. Refresh tokens are stored hashed in Postgres with device metadata → session list + revocation.
4. OAuth: web redirects to `GET /api/auth/google|github` → provider → `GET /api/auth/:provider/callback` exchanges the code server-side, upserts user + `OAuthAccount`, sets refresh cookie, redirects to `web/auth/callback` which silently refreshes.
5. Email verification & password reset: single-use hashed tokens with expiry; mailer logs to console in dev (SMTP-ready interface).

CSRF: state-changing endpoints require the bearer access token (not readable cross-site); the refresh endpoint only issues tokens for its own cookie and is `SameSite=Lax`.

## 6. Canvas architecture

- One Konva `Stage` with layers: `grid` (listening=false) → `objects` → `selection/guides` → `cursors`.
- `boardStore` holds `Record<objectId, BoardObject>` + `zOrder: string[]`. Components subscribe per-object where possible.
- Pointer input goes through the active *tool strategy* (`select`, `pen`, `shape`, …) — each tool implements `onPointerDown/Move/Up`.
- History: command stack of inverse ops (`{ redo: Op[], undo: Op[] }`), capped at 100 entries.
- Persistence: ops stream over sockets; server applies to Postgres (`BoardObject` rows) and debounce-snapshots versions.

## 7. Performance strategy

- Dynamic import of the entire board editor (`next/dynamic`, no SSR) — Konva never lands in the marketing/dashboard bundles.
- Cursor/drag socket emits throttled (30/s) and batched; drawing points simplified (distance filter).
- Dashboard lists virtualized (custom windowing) past 50 items; images via `next/image` + Cloudinary transforms.
- Memoized selectors; `React.memo` on canvas object components; stable callback refs.

## 8. Observability & ops

- Structured logger (pino-style levels) with request ids; central error handler logs stack + context.
- `/healthz` (liveness) and `/readyz` (DB + Redis ping) for Render health checks.
- Graceful shutdown: stop accepting connections, flush socket disconnects, close Prisma/Redis.
