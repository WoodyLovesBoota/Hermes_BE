# Hermes Backend

> REST API for **Hermes**, my personal AI agent. It is the single source of truth for the agent's skill data, used by both the agent and the [Hermes web client](https://github.com/WoodyLovesBoota/Hermes).

![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres-3FCF8E?logo=supabase&logoColor=white)
![Swagger](https://img.shields.io/badge/Swagger-OpenAPI-85EA2D?logo=swagger&logoColor=black)

## Overview

Hermes is an AI assistant that helps with everyday life: saved places, diet logs, groceries, fridge inventory and a morning briefing. This service stores all of that data and exposes it over a simple REST API.

It has two clients:

1. **The Hermes agent** reads and writes data through HTTP tool calls during a conversation.
2. **The Hermes web client** (Next.js) shows the same data as screens, through its own server (BFF), so the API key never reaches the browser.

## Features

- **Domain modules** with full CRUD: cart, places, food logs, fridge items (plus `items`, the reference template for new modules).
- **Morning briefing**: one snapshot per user (weather, rain, schedule, protein goal, FX rates, news). The agent saves it with `PUT /briefing`, and `GET /briefing` always returns a complete, normalized object so the frontend can render it without null checks.
- **Generic collections**: the agent can create a new "skill" at runtime by registering a collection (name, display name, field schema, default view). Items are stored as JSON and validated against that schema, so a new skill needs no new table or deploy. Errors include self-correction hints (allowed types, allowed keys) so the agent can fix its own request.
- **Real-time updates**: a Server-Sent Events stream (`GET /api/events`) pushes collection and item changes, so the web client adds tabs and refetches lists live.
- **API key auth** on every endpoint except health and docs, through a single global guard that can be swapped for per-user auth later.
- **Strict validation and one error format** for every endpoint.
- **Swagger UI** at `/docs`, plus a full written spec in [`docs/API.md`](docs/API.md).

## Tech Stack

| Area | Technology |
| --- | --- |
| Framework | NestJS 11 (TypeScript) |
| Database | Supabase (managed PostgreSQL) |
| ORM | Prisma 6, with migrations |
| Validation | class-validator, class-transformer, global `ValidationPipe` |
| API docs | `@nestjs/swagger` (OpenAPI) |
| Config | `@nestjs/config` with env validation at boot |
| Tooling | ESLint, Prettier |

## Architecture

```
Hermes agent ──(x-api-key)──────────────┐
                                        ▼
Browser ──► Web client server (BFF) ──► NestJS API ──► Prisma ──► Supabase Postgres
                 ▲                          │
                 └──── SSE /api/events ─────┘
```

```
src/
├─ main.ts                 # bootstrap: global ValidationPipe, Swagger, exception filter
├─ app.module.ts           # root module + global ApiKeyGuard (APP_GUARD)
├─ config/                 # .env validation at boot
├─ common/
│  ├─ auth/                # ApiKeyGuard, @Public() decorator
│  ├─ filters/             # one error response format
│  └─ owner/               # fills ownerId for the single owner
├─ prisma/                 # global PrismaModule + PrismaService
├─ health/                 # GET /health (no auth)
├─ items/                  # reference CRUD module (template for new skills)
├─ cart/ places/ food/ fridge/
├─ briefing/               # single snapshot per user + normalizer
├─ collections/            # runtime-defined skills with JSON schema
└─ events/                 # in-memory SSE broadcaster
prisma/schema.prisma       # data models + migrations
docs/API.md                # full API spec
```

### Design decisions

- **Shared model rules.** Every table has `id` (UUID from the database), `ownerId`, `createdAt` and `updatedAt`. The app is single-user today, but `ownerId` keeps the door open for multiple users.
- **Swappable auth.** Auth is one global guard. Moving to Supabase Auth means changing one `useClass` in `app.module.ts`, with no changes to domain controllers or services.
- **The API key stays on servers.** A key in the browser could be read from dev tools and used to read or write the whole database. The web client calls this API from its own server and talks to the browser with sessions only.
- **Two database URLs.** App queries go through Supabase's transaction pooler (port 6543). Migrations use a direct or session connection (port 5432), because migrations must not run through a transaction pooler. Prisma supports this with `directUrl`.
- **Simple SSE.** One process and one user, so the event broadcaster keeps open connections in memory instead of using an external pub/sub. It sends a keep-alive ping every 15 seconds.

## API at a glance

All list endpoints support `skip` and `take` for pagination.

| Domain | Endpoints |
| --- | --- |
| Health | `GET /health` |
| Items, Cart, Places, Food, Fridge | `POST /<domain>`, `GET /<domain>`, `GET /<domain>/:id`, `PATCH /<domain>/:id`, `DELETE /<domain>/:id` |
| Briefing | `GET /briefing`, `PUT /briefing`, `PATCH /briefing` |
| Collections | `POST/GET /api/collections`, `GET/PATCH/DELETE /api/collections/:name`, plus the same CRUD for `/api/collections/:name/items` |
| Events | `GET /api/events` (SSE) |

Error responses always look like this:

```json
{
  "statusCode": 404,
  "error": "NotFoundException",
  "message": "Item <id> not found.",
  "path": "/items/<id>",
  "timestamp": "2026-06-07T00:00:00.000Z"
}
```

See [`docs/API.md`](docs/API.md) for every field and rule.

## Getting Started

### 1. Install

```bash
npm install
```

### 2. Create a Supabase project

Create a project at [supabase.com](https://supabase.com), then copy two connection strings from **Settings → Database → Connection string**:

| Variable | Mode | Port | Used for |
| --- | --- | --- | --- |
| `DATABASE_URL` | Transaction pooler | 6543 | App queries (add `?pgbouncer=true`) |
| `DIRECT_URL` | Direct connection or Session pooler | 5432 | `prisma migrate` only |

> **IPv6 note:** a new Supabase project's direct connection is IPv6 only. On a network without IPv6, `prisma migrate` fails with `P1001`. Use the session pooler (IPv4) for `DIRECT_URL` instead.

### 3. Set environment variables

```bash
cp .env.example .env
```

```bash
DATABASE_URL="postgresql://postgres.<ref>:[PW]@aws-1-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.<ref>:[PW]@aws-1-<region>.pooler.supabase.com:5432/postgres"
API_KEY="<long random string, e.g. openssl rand -hex 32>"
OWNER_ID="woody"
PORT=3000
```

### 4. Generate the client and run migrations

```bash
npm run prisma:generate
npm run prisma:migrate     # use npm run prisma:deploy in production
```

### 5. Run

```bash
npm run start:dev
```

- API: http://localhost:3000
- Swagger UI: http://localhost:3000/docs (use **Authorize** to enter your `x-api-key`)

```bash
curl http://localhost:3000/health

curl -X POST http://localhost:3000/cart \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{"name":"Milk","quantity":2}'
```

## Adding a new skill module

1. Add a model to `prisma/schema.prisma` (the four shared fields plus domain fields), then run `npm run prisma:migrate`.
2. Copy `src/items/` to `src/<domain>/` and rename the model, DTOs and filters.
3. Register the module in `src/app.module.ts`.
4. Update [`docs/API.md`](docs/API.md) in the same commit.

For skills that don't need their own table, use the generic collections API instead.

## Scripts

| Command | Description |
| --- | --- |
| `npm run start:dev` | Dev server (watch mode) |
| `npm run build` | Production build |
| `npm run start:prod` | Run the build |
| `npm run lint` | ESLint (auto fix) |
| `npm run format` | Prettier |
| `npm run prisma:generate` | Generate the Prisma client |
| `npm run prisma:migrate` | Dev migration (`migrate dev`) |
| `npm run prisma:deploy` | Production migration (`migrate deploy`) |
| `npm run prisma:studio` | Prisma Studio (database GUI) |
