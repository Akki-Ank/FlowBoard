# FlowBoard — Implementation Roadmap

Each milestone ends with verification (typecheck, lint, build, manual pass of the affected surface) and a meaningful git commit.

| # | Milestone | Scope | Exit criteria |
|---|-----------|-------|---------------|
| M0 | Repo & docs | git, workspace scaffolding, PRD/architecture/DB/API/realtime/deployment docs | docs complete, first commit |
| M1 | Shared package | types, Zod schemas, permission matrix, socket event map, constants | `pnpm --filter shared build` green |
| M2 | Backend foundation | env config, Prisma schema, prisma/redis/logger libs, error handling, security middleware, health endpoints | server boots, `/healthz` 200 |
| M3 | Backend auth | register/login/refresh rotation/logout, Google+GitHub OAuth, email verify, password reset, session management, RBAC middleware | auth flows pass manual API tests |
| M4 | Backend domain | users, workspaces, members, boards, objects, versions, chat, comments, files, notifications, activity, search | endpoints exercised via seed + smoke script |
| M5 | Backend realtime | socket gateway, rooms, presence, cursors, object ops, chat events, Redis adapter | two socket clients sync ops |
| M6 | Frontend foundation | Next.js app, tokens/theme, ui primitives, api/query/socket clients, stores, app shell | `pnpm --filter web build` green |
| M7 | Landing page | animated hero, mesh gradient, parallax, glass, stats, marquee, testimonials, pricing, FAQ, footer | Lighthouse pass, reduced-motion verified |
| M8 | Auth UI | login/register/forgot/reset/verify + OAuth + guarded routes | end-to-end auth against local API |
| M9 | Dashboard | sidebar shell, workspace cards + sections, templates, ⌘K search, notifications, create/join | full dashboard flows |
| M10 | Workspace | overview, members & roles, chat (threads/mentions/pins), files, settings | realtime chat between two browsers |
| M11 | Whiteboard | infinite canvas, all tools, selection/layers/history, autosave, live cursors + object sync, comments, export | two browsers co-edit a board |
| M12 | Profile & settings | profile, sessions, connected accounts, settings incl. export/delete | flows verified |
| M13 | Polish & ship | skeletons, error boundaries, perf passes, seed, `render.yaml`/`vercel.json`, final verification | both apps build clean; deploy-ready |

## Definition of done (per feature)

- Typed end-to-end (shared schemas), validated inputs, RBAC enforced.
- Responsive (360px → 1920px), keyboard accessible, reduced-motion safe.
- Loading, empty, and error states designed — no raw spinners.
- No TODOs, no dead files, no duplicated logic.
