# FlowBoard — REST API Specification

Base URL: `/api/v1`. JSON everywhere. Auth: `Authorization: Bearer <accessToken>` unless marked *public*. Errors: `{ "error": { "code": string, "message": string, "details?": unknown } }` with proper HTTP status. All bodies validated with Zod schemas from `@flowboard/shared`.

Pagination: `?cursor=<id>&limit=<n≤100>` → `{ items, nextCursor }`.

## Auth (`/auth`) — *public unless noted*

| Method | Path | Body / Notes |
|--------|------|--------------|
| POST | `/auth/register` | `{ name, email, password }` → `{ user, accessToken }` + refresh cookie; sends verify email |
| POST | `/auth/login` | `{ email, password }` → same shape |
| POST | `/auth/refresh` | cookie-only → `{ user, accessToken }`; rotates refresh token |
| POST | `/auth/logout` | revokes current refresh token, clears cookie |
| GET | `/auth/google` · `/auth/github` | redirect to provider (`?redirect=` post-login path) |
| GET | `/auth/google/callback` · `/auth/github/callback` | code exchange → set cookie → 302 to web `/auth/callback` |
| POST | `/auth/verify-email` | `{ token }` |
| POST | `/auth/resend-verification` | 🔒 bearer |
| POST | `/auth/forgot-password` | `{ email }` (always 200) |
| POST | `/auth/reset-password` | `{ token, password }` — revokes all sessions |
| GET | `/auth/sessions` | 🔒 list active sessions `{ id, userAgent, ip, lastUsedAt, current }` |
| DELETE | `/auth/sessions/:id` · `/auth/sessions` | 🔒 revoke one / all others |

## Users (`/users`) 🔒

| Method | Path | Notes |
|--------|------|-------|
| GET | `/users/me` | full profile + preferences + stats `{ workspaces, boards, edits }` |
| PATCH | `/users/me` | `{ name?, bio?, avatarUrl?, bannerUrl?, preferences? }` |
| PATCH | `/users/me/password` | `{ currentPassword?, newPassword }` (current optional for OAuth-only) |
| GET | `/users/me/export` | full account data JSON download |
| DELETE | `/users/me` | `{ password? }` — delete account |
| GET | `/users/me/oauth` | connected accounts; DELETE `/users/me/oauth/:provider` to unlink |
| POST | `/users/me/avatar/sign` | Cloudinary signed upload params for a personal avatar/banner (not workspace content, so no membership needed) |

## Workspaces (`/workspaces`) 🔒

| Method | Path | Role | Notes |
|--------|------|------|-------|
| GET | `/workspaces` | member | list mine (with role, pinned, favorited, counts, lastActivity); `?filter=archived\|trash` |
| POST | `/workspaces` | any | `{ name, description?, icon?, themeColor?, visibility? }` |
| GET | `/workspaces/:id` | member/public | details + my role + member preview |
| PATCH | `/workspaces/:id` | admin | settings incl. visibility |
| DELETE | `/workspaces/:id` | owner | → trash; `POST /:id/restore` (owner); `DELETE /:id/permanent` (owner) |
| POST | `/workspaces/:id/pin` · `/favorite` | member | toggles |
| POST | `/workspaces/join` | any | `{ code }` join by code |
| GET | `/workspaces/invite/:token` | *public* | invite preview; `POST` (🔒) accepts |
| POST | `/workspaces/:id/join-code/rotate` | admin | new code + invite token |
| GET | `/workspaces/:id/activity` | member | paginated activity feed |

## Members (`/workspaces/:id/members`) 🔒

GET list (member) · PATCH `/:userId` `{ role }` (admin; owner-role changes owner-only) · DELETE `/:userId` (admin, or self to leave) · POST `/transfer-ownership` `{ userId }` (owner).

## Boards (`/workspaces/:id/boards`, `/boards/:boardId`) 🔒

| Method | Path | Role | Notes |
|--------|------|------|-------|
| GET | `/workspaces/:id/boards` | member | `?filter=trash`, sorted by lastEditedAt |
| POST | `/workspaces/:id/boards` | editor | `{ title, template? }` — template pre-populates objects |
| GET | `/boards/:boardId` | member | meta + all live objects |
| PATCH | `/boards/:boardId` | editor | title, description, icon, background, thumbnailUrl |
| DELETE | `/boards/:boardId` | editor | trash; `/restore`, `/permanent` as workspaces |
| POST | `/boards/:boardId/duplicate` | editor | |
| GET | `/boards/:boardId/versions` | member | list snapshots |
| POST | `/boards/:boardId/versions` | editor | manual snapshot `{ label? }` |
| POST | `/boards/:boardId/versions/:versionId/restore` | editor | snapshot current state, then restore |
| GET | `/boards/:boardId/export?format=json` | member | (PNG/SVG/PDF are client-side) |

Objects are written through sockets (see REALTIME.md); a REST fallback `PUT /boards/:boardId/objects` (editor) bulk-upserts for import/restore.

## Comments (`/boards/:boardId/comments`) 🔒

GET list (member) · POST `{ body, objectId?, x?, y? }` (viewer+) · PATCH `/:commentId` (author) · DELETE (author/admin) · POST `/:commentId/resolve` + `/unresolve` (editor) · POST `/:commentId/replies` `{ body }` (viewer+).

## Chat (`/workspaces/:id/messages`) 🔒

GET cursor-paginated (`?parentId=` for threads, `?pinned=true`) · POST `{ body, parentId?, attachments?, mentions? }` (viewer+) · PATCH `/:messageId` (author) · DELETE (author/admin) · POST `/:messageId/pin` + `/unpin` (editor) · POST `/:messageId/reactions` `{ emoji }` toggle (viewer+).

## Files (`/workspaces/:id/files`) 🔒

| Method | Path | Role | Notes |
|--------|------|------|-------|
| GET | `/files?folderId=` | member | folders + assets |
| POST | `/files/sign` | editor | `{ filename, mimeType, sizeBytes }` → Cloudinary signed upload params |
| POST | `/files` | editor | `{ name, mimeType, sizeBytes, cloudinaryPublicId, url, width?, height?, folderId? }` confirm |
| PATCH | `/files/:fileId` | editor | rename / move `{ name?, folderId? }` |
| DELETE | `/files/:fileId` | editor | soft delete |
| POST · PATCH · DELETE | `/folders` `/folders/:folderId` | editor | create / rename+move / soft delete |

## Notifications (`/notifications`) 🔒

GET cursor-paginated + `?unread=true` · GET `/unread-count` · POST `/:id/read`, `/read-all` · DELETE `/:id`.

## Search (`/search`) 🔒

GET `?q=` → `{ workspaces[], boards[], members[] }` scoped to caller's memberships.

## Rate limits

Global 300 req/min/IP · auth endpoints 10 req/min/IP · uploads 30/min/user. `429` with `Retry-After`.
