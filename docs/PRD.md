# FlowBoard — Product Requirements Document

**Version:** 1.0 · **Date:** 2026-07-16 · **Status:** Approved for build

## 1. Vision

FlowBoard is a premium collaborative whiteboard platform where teams sketch, plan, and decide together in realtime. It draws inspiration from Miro (infinite canvas), FigJam (playfulness), Notion (workspace structure), and Linear (interface craft) — but has its own identity: **calm, luminous, and fast**. The brand voice is "a quiet studio with the lights on": deep indigo surfaces, aurora-gradient accents, generous whitespace, motion that never shouts.

## 2. Goals

1. Demonstrate production-grade full-stack engineering: typed APIs, RBAC, realtime sync, canvas rendering, and deployment.
2. Ship a product that *feels* commercial: handcrafted pages, micro-interactions, accessibility, dark/light themes.
3. Keep the codebase clean enough that a new engineer is productive within a day.

### Non-goals (v1)

- Native mobile apps (responsive web only).
- Offline-first editing (autosave + reconnect recovery instead).
- Billing/payments (pricing page is informational).
- Video/audio calls.

## 3. Personas

| Persona | Needs |
|---------|-------|
| **Product designer "Mira"** | Fast canvas, precise shapes, frames for presenting, export to PNG/SVG |
| **Engineering lead "Devon"** | Flowcharts, workspace roles, comment threads, keyboard-first navigation |
| **Facilitator "Sam"** | Sticky notes, templates, realtime cursors, invite links, guest access |

## 4. Feature specification

### 4.1 Authentication
- Email/password register + login with Zod-validated forms.
- Google OAuth and GitHub OAuth (authorization-code flow handled by the API).
- Email verification (token link) and password reset (token link).
- Access token (15 min, in memory) + refresh token (30 days, httpOnly secure cookie, rotated on every refresh, revocable).
- Session management: users can list and revoke active sessions.

### 4.2 Workspaces
- A workspace has: name, slug, description, icon (emoji), theme color, cover image, visibility (`PRIVATE` | `PUBLIC` | `INVITE_ONLY`), join code (8-char), invite link.
- Creator becomes **Owner**. Roles: Owner > Admin > Editor > Viewer > Guest.
- Permission matrix (enforced server-side in middleware, mirrored client-side for UI affordances):

| Action | Owner | Admin | Editor | Viewer | Guest |
|--------|:--:|:--:|:--:|:--:|:--:|
| Delete workspace / transfer ownership | ✅ | — | — | — | — |
| Edit workspace settings, manage roles | ✅ | ✅ | — | — | — |
| Invite / remove members, regenerate join code | ✅ | ✅ | — | — | — |
| Create / edit / delete boards & objects | ✅ | ✅ | ✅ | — | — |
| Upload files, send chat, comment | ✅ | ✅ | ✅ | ✅* | — |
| View boards, chat, files | ✅ | ✅ | ✅ | ✅ | ✅ |

\* Viewers can chat and comment but not edit canvas content.

### 4.3 Dashboard
- Workspace grid with cards (icon, cover gradient, member avatars, board count, last activity).
- Sections: Recent, Pinned, Favorites, Archived, Trash (30-day soft delete).
- Board templates gallery (blank, brainstorm, retro, flowchart, kanban, mind map).
- Global search (⌘K palette): workspaces, boards, members.
- Notifications tray (invites, mentions, comments) with read state.
- Activity feed per workspace.
- Join workspace by code; create workspace dialog with live preview.

### 4.4 Whiteboard
- Infinite canvas (React Konva), 60 fps pan/zoom (wheel, pinch, space-drag), 10%–400% zoom.
- Tools: select, hand, pen (freehand, smoothed), highlighter, eraser, shapes (rect, ellipse, diamond, triangle, arrow, line), connector (for flowcharts/mind maps), text, sticky note, frame, table, image, emoji/icon stamp.
- Object model: every object has id, type, transform (x, y, rotation, scale), style, zIndex, groupId, frameId.
- Editing: multi-select (click, shift-click, marquee), group/ungroup, align/distribute, snap-to-grid + smart guides, layer panel with reorder/lock/hide, copy/paste/duplicate.
- History: undo/redo (client op stack), version history (server snapshots), autosave (debounced 2s).
- Media: image upload (Cloudinary), SVG import, PDF page import (rendered to image).
- Export: PNG, SVG, PDF, JSON.
- Comments: anchored to canvas points or objects, threaded, resolvable, with mentions.

### 4.5 Realtime collaboration
- Presence avatars, live cursors (name + color, interpolated), live selections (colored outlines), typing indicators.
- Object sync: create/update/delete/transform ops broadcast via Socket.IO, last-writer-wins per property with server timestamps; deletes tombstoned to prevent resurrection.
- Heartbeat + automatic reconnect with state re-hydration (full board fetch on rejoin).

### 4.6 Chat & comments
- Per-workspace chat channel: messages, thread replies, @mentions, emoji reactions, pinned messages, image attachments.
- Mentions create notifications.

### 4.7 Files
- Per-workspace file manager: folders, drag-drop upload, previews (image/pdf), rename, move, soft delete. Cloudinary storage.

### 4.8 Profile & settings
- Profile: avatar, banner, display name, bio, statistics (boards created, edits, workspaces), recent activity, active sessions, connected OAuth accounts, security (change password).
- Settings: theme (light/dark/system), reduced motion, notification preferences, language (en scaffold), keyboard shortcuts reference, export account data (JSON), delete account.

## 5. Quality bar

- **Performance:** LCP < 2.5s on landing; canvas interactions at 60fps with 500 objects; socket cursor events throttled to 30/s; lists virtualized past 50 items.
- **Accessibility:** WCAG 2.1 AA; full keyboard navigation; visible focus rings; `prefers-reduced-motion` respected; ARIA on all interactive components; color contrast ≥ 4.5:1.
- **Security:** helmet, rate limiting (per-IP + per-user), Zod validation on every input, RBAC middleware, parameterized queries via Prisma, sameSite cookies + CSRF-safe design (bearer access token), XSS-safe rendering (no dangerouslySetInnerHTML with user content).
- **Motion:** 150–300ms micro-interactions, natural easing (`cubic-bezier(0.22, 1, 0.36, 1)`), no motion on `prefers-reduced-motion`.

## 6. Brand

- **Name:** FlowBoard. **Logo:** rounded-square with an aurora "flow ribbon" glyph.
- **Palette:** Ink `#0B0D14`, Surface `#12141D`, Primary (Iris) `#6E62FF`, Accent (Aurora) gradient `#6E62FF → #37C8FF → #4ADE80`, warm highlight `#FFB86B`.
- **Type:** `Sora` for display, `Inter` for UI, `JetBrains Mono` for code/join-codes.
- **Feel:** glassmorphism used sparingly (nav, hero cards), soft 24–48px radii on marketing, 8–12px in app, shadows are tinted (indigo, low alpha), never pure black.

## 7. Success metrics (portfolio context)

- Lighthouse ≥ 95 accessibility / ≥ 90 performance on landing.
- Two browsers editing the same board see each other's cursors and objects < 150ms apart on LAN.
- Zero `any` in exported types; zero TODOs; CI-green typecheck + lint + build.
