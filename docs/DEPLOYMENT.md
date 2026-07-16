# FlowBoard — Deployment Guide

## Overview

| Piece | Service | Notes |
|-------|---------|-------|
| `apps/web` | **Vercel** | Next.js, static marketing + client app |
| `apps/api` | **Render** (Web Service) | Node, WebSockets enabled |
| PostgreSQL | **Neon** | pooled connection string for Prisma |
| Redis | **Upstash** | TLS `rediss://` URL, used for presence/pub-sub/rate limits |
| Media | **Cloudinary** | signed uploads |

## 1. Neon

1. Create project → copy the **pooled** connection string into `DATABASE_URL` and the **direct** string into `DIRECT_URL` (Prisma migrations need direct).
2. Run `pnpm --filter @flowboard/api db:deploy` (applies `prisma migrate deploy`).

## 2. Upstash

Create a Redis database → copy `rediss://default:<password>@<host>:<port>` into `REDIS_URL`.

## 3. Render (API)

- New **Web Service** from repo, root directory `.` (monorepo-aware commands below), or use the checked-in `render.yaml` blueprint.
- Build: `corepack enable && pnpm install --frozen-lockfile && pnpm --filter @flowboard/shared build && pnpm --filter @flowboard/api build`
- Start: `pnpm --filter @flowboard/api start`
- Health check path: `/readyz`.
- Environment (see `apps/api/.env.example` for the full list):
  `NODE_ENV=production`, `PORT=10000`, `DATABASE_URL`, `DIRECT_URL`, `REDIS_URL`,
  `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (32+ random bytes each),
  `WEB_URL=https://<your-web>.vercel.app`, `API_URL=https://<your-api>.onrender.com`,
  `COOKIE_DOMAIN` (leave unset for onrender.com),
  `GOOGLE_CLIENT_ID/SECRET`, `GITHUB_CLIENT_ID/SECRET`,
  `CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET`,
  `SMTP_HOST/PORT/USER/PASS/FROM` (optional — logs emails when unset).

## 4. Vercel (Web)

- Import repo → framework Next.js → root directory `apps/web`.
- Build command: `cd ../.. && pnpm install --frozen-lockfile && pnpm --filter @flowboard/shared build && pnpm --filter @flowboard/web build` (or rely on the checked-in `vercel.json`).
- Environment: `NEXT_PUBLIC_API_URL=https://<api>.onrender.com`, `NEXT_PUBLIC_SOCKET_URL` (same), `NEXT_PUBLIC_APP_URL=https://<web>.vercel.app`.

## 5. OAuth apps

- **Google** (console.cloud.google.com → Credentials → OAuth client, type Web): authorized redirect URI `https://<api>.onrender.com/api/v1/auth/google/callback` (+ `http://localhost:4000/...` for dev).
- **GitHub** (Settings → Developer settings → OAuth Apps): callback `https://<api>.onrender.com/api/v1/auth/github/callback`.

## 6. Cross-site cookies

Web (vercel.app) and API (onrender.com) are cross-site, so in production the refresh cookie is set with `SameSite=None; Secure` and CORS allows `WEB_URL` with credentials. The API sets `app.set("trust proxy", 1)` for correct IPs behind Render's proxy.

## 7. Local development

```bash
pnpm install
cp apps/api/.env.example apps/api/.env      # fill DATABASE_URL (local postgres or Neon dev branch)
cp apps/web/.env.example apps/web/.env.local
pnpm --filter @flowboard/api db:push && pnpm --filter @flowboard/api db:seed
pnpm dev     # web :3000, api :4000
```

Redis is optional in dev — presence falls back to in-memory when `REDIS_URL` is unset. Emails log to the console when SMTP is unset. Demo login (after seed): `demo@flowboard.app` / `FlowBoard!Demo1`.
