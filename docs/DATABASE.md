# FlowBoard — Database Design

PostgreSQL via Prisma. All ids are `cuid`. All timestamps `timestamptz`. Soft deletes use `deletedAt` (30-day trash) on `Workspace`, `Board`, `FileAsset`, `FileFolder`.

## Entity relationship overview

```
User ─┬─< RefreshToken (sessions)
      ├─< OAuthAccount (google/github)
      ├─< AuthToken (email verify / password reset)
      ├─< WorkspaceMember >─ Workspace ─┬─< Board ─┬─< BoardObject
      ├─< Notification                  │          ├─< BoardVersion (snapshots)
      ├─< ChatMessage                   │          └─< Comment ─< CommentReply
      └─< ActivityLog                   ├─< ChatMessage ─< (thread replies, self-ref)
                                        ├─< FileFolder ─< FileAsset
                                        └─< ActivityLog
```

## Tables

### User
`id, email (unique), passwordHash?, name, avatarUrl?, bannerUrl?, bio?, emailVerifiedAt?, preferences (json: theme, reducedMotion, notifications, language), createdAt, updatedAt`
- `passwordHash` nullable — OAuth-only accounts have none.

### OAuthAccount
`id, userId FK, provider (GOOGLE|GITHUB), providerAccountId, createdAt`
- Unique `(provider, providerAccountId)`; unique `(provider, userId)`.

### RefreshToken  *(doubles as session record)*
`id, userId FK, tokenHash (unique), userAgent?, ip?, lastUsedAt, expiresAt, revokedAt?, replacedById?, createdAt`
- Rotation: on refresh, old row gets `revokedAt` + `replacedById`. Reuse of a revoked token revokes the whole chain (theft detection).

### AuthToken
`id, userId FK, type (EMAIL_VERIFY|PASSWORD_RESET), tokenHash (unique), expiresAt, usedAt?, createdAt`

### Workspace
`id, name, slug (unique), description?, icon (emoji), themeColor, coverImageUrl?, visibility (PRIVATE|PUBLIC|INVITE_ONLY), joinCode (unique, 8 chars), inviteToken (unique), ownerId FK, deletedAt?, createdAt, updatedAt`

### WorkspaceMember
`id, workspaceId FK, userId FK, role (OWNER|ADMIN|EDITOR|VIEWER|GUEST), pinnedAt?, favoritedAt?, lastVisitedAt?, joinedAt`
- Unique `(workspaceId, userId)`. Pin/favorite are per-member, hence stored here.

### Board
`id, workspaceId FK, title, description?, icon?, thumbnailUrl?, background (json: color, grid type/size), createdById FK, lastEditedAt, deletedAt?, createdAt, updatedAt`

### BoardObject
`id (client-generated cuid), boardId FK, type (STICKY|TEXT|RECT|ELLIPSE|DIAMOND|TRIANGLE|LINE|ARROW|CONNECTOR|PEN|HIGHLIGHTER|FRAME|IMAGE|TABLE|EMOJI), x, y, rotation, width?, height?, zIndex, groupId?, frameId?, locked, data (json: type-specific — points, text, fill, stroke, fontSize, connector endpoints…), createdById FK, deletedAt?, createdAt, updatedAt`
- Index `(boardId, deletedAt)`. Tombstones (`deletedAt`) keep realtime deletes idempotent; purged with version history compaction.
- Property-level LWW uses `updatedAt` set by the server on each op.

### BoardVersion
`id, boardId FK, snapshot (json: full object array), objectCount, createdById?, label?, createdAt`
- Written on interval (max 1/2min while dirty) and on manual "save version". Keep last 50.

### Comment
`id, boardId FK, authorId FK, objectId?, x?, y?, body, resolvedAt?, resolvedById?, createdAt, updatedAt` and `CommentReply(id, commentId FK, authorId FK, body, createdAt)`

### ChatMessage
`id, workspaceId FK, authorId FK, body, parentId? (self-ref thread), attachments (json[]), mentions (userId[]), pinnedAt?, pinnedById?, editedAt?, deletedAt?, createdAt`
- Index `(workspaceId, parentId, createdAt)`.

### Reaction
`id, messageId FK, userId FK, emoji` — unique `(messageId, userId, emoji)`.

### FileFolder / FileAsset
`FileFolder: id, workspaceId FK, name, parentId?, deletedAt?, createdAt`
`FileAsset: id, workspaceId FK, folderId?, uploaderId FK, name, mimeType, sizeBytes, cloudinaryPublicId, url, width?, height?, deletedAt?, createdAt`

### Notification
`id, userId FK, type (INVITE|MENTION|COMMENT|COMMENT_REPLY|ROLE_CHANGE|WORKSPACE_JOIN), title, body, link?, actorId?, readAt?, createdAt`
- Index `(userId, readAt, createdAt)`.

### ActivityLog
`id, workspaceId FK, actorId FK, action (e.g. BOARD_CREATED, MEMBER_JOINED, FILE_UPLOADED, ROLE_CHANGED…), targetType?, targetId?, meta (json), createdAt`
- Index `(workspaceId, createdAt desc)`.

## Indexing strategy

- FKs indexed automatically by Prisma relation scalars where queried (`@@index` added explicitly on hot paths listed above).
- `Workspace.slug`, `joinCode`, `inviteToken`, `User.email`, `RefreshToken.tokenHash`, `AuthToken.tokenHash` unique B-trees.
- Trash queries: partial-style `(deletedAt)` composite indexes.

## Data lifecycle

- **Trash:** soft-deleted rows hidden from normal queries; restorable ≤ 30 days; a cleanup job (invoked on server boot + daily interval) hard-deletes older rows.
- **Cascade:** deleting a workspace hard-deletes children (Prisma `onDelete: Cascade`); user deletion anonymizes authored content (`authorId` set null where relation optional) and cascades personal rows.
