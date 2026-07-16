# FlowBoard

**A premium collaborative whiteboard platform.** Infinite canvas, realtime multiplayer, workspaces, chat, and a design language of its own.

![status](https://img.shields.io/badge/status-in%20development-blueviolet) ![license](https://img.shields.io/badge/license-MIT-blue)

## What is FlowBoard?

FlowBoard is where teams think together. It combines an infinite realtime whiteboard (drawing, shapes, sticky notes, frames, mind maps, flowcharts) with workspace collaboration (roles, chat, comments, files) in a single, fast, handcrafted product.

## Monorepo layout

```
flowboard/
├── apps/
│   ├── web/        # Next.js frontend (Vercel)
│   └── api/        # Express + Socket.IO backend (Render)
├── packages/
│   └── shared/     # Shared types, constants, validation schemas
└── docs/           # PRD, architecture, database, API, realtime, roadmap
```

## Tech stack

| Layer     | Technology |
|-----------|------------|
| Frontend  | Next.js 15, TypeScript, Tailwind CSS 4, shadcn/ui, Framer Motion, React Konva, Zustand, TanStack Query, React Hook Form, Zod |
| Backend   | Node.js, Express 5, TypeScript, Socket.IO, Prisma, JWT, Passport-style OAuth (Google, GitHub), Cloudinary |
| Data      | PostgreSQL (Neon), Redis (Upstash) |
| Deploy    | Vercel (web), Render (api) |

## Getting started

```bash
# 1. Install dependencies (pnpm workspace)
pnpm install

# 2. Configure environment
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local

# 3. Prepare the database
pnpm --filter @flowboard/api db:push
pnpm --filter @flowboard/api db:seed

# 4. Run everything
pnpm dev            # web on :3000, api on :4000
```

## Documentation

| Doc | Contents |
|-----|----------|
| [docs/PRD.md](docs/PRD.md) | Product requirements, personas, feature specs |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System design, folder structure, state management |
| [docs/DATABASE.md](docs/DATABASE.md) | Schema design, entity relationships, indexing strategy |
| [docs/API.md](docs/API.md) | REST API specification |
| [docs/REALTIME.md](docs/REALTIME.md) | Socket.IO architecture, rooms, events, conflict resolution |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Vercel / Render / Neon / Upstash deployment guide |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Milestones and delivery plan |

## Scripts

| Command | Effect |
|---------|--------|
| `pnpm dev` | Run web + api concurrently |
| `pnpm build` | Build all packages |
| `pnpm lint` | Lint all packages |
| `pnpm typecheck` | Typecheck all packages |

## License

MIT
