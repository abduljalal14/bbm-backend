# BBM Backend (NestJS + TypeORM + PostgreSQL + Redis + Socket.IO)

Clean Modular Monolith backend for **`bbm-client`** (React Native).

## Architecture Overview
- **Framework**: NestJS v12 (TypeScript ESM)
- **Database**: PostgreSQL 16 + **TypeORM** (`src/database/entities/`)
- **Realtime**: Socket.IO Gateway (`/bbm`) with room isolation (`user:<id>`, `conversation:<id>`)
- **Cache / Presence / Rate-Limit**: Redis 7 (`ioredis`) with graceful in-memory fallback
- **API Docs**: Swagger / OpenAPI at `/api/docs`
- **Security**: JWT Access & Refresh Tokens, `bcryptjs`, global `ValidationPipe`, `ThrottlerGuard`, and per-conversation `PING!!!` rate limiting

## Folder Structure
```text
src/
├── common/             # Decorators, exception filter, response interceptor, BBM PIN generator
├── config/             # Fail-fast environment validation
├── database/           # TypeORM entities (16 tables), DatabaseModule, CLI DataSource
├── infrastructure/     # RedisService (presence, typing, PING rate-limit)
└── modules/
    ├── auth/           # Register (auto 8-char BBM PIN), Login, Refresh, JWT Guard
    ├── users/          # Profile, status, listeningTo, avatarIndex, lookup by PIN
    ├── contacts/       # Contacts list with online presence, block/unblock, remove
    ├── invites/        # Send by BBM PIN, Accept (mutual contacts), Decline/Cancel
    ├── conversations/  # Direct, Private, and Group conversations
    ├── messages/       # History pagination, Text/Timed/Broadcast, PING!!!, Retract, D/R receipts
    ├── groups/         # BBM Groups & Lobby (shared Lists & Events)
    ├── feeds/          # Status timeline & Likes
    ├── channels/       # BBM Channels (C00XXXXXX PIN), subscribe, posts & likes
    ├── realtime/       # Socket.IO /bbm gateway (presence, typing, realtime messaging)
    └── health/         # GET /api/v1/health (API, PostgreSQL, Redis)
```

## Quick Start (Local Development)

1. Copy environment variables:
   ```powershell
   copy .env.example .env
   ```
2. Start PostgreSQL 16 & Redis 7 via Docker Compose:
   ```powershell
   docker compose up -d
   ```
3. Run the development server:
   ```powershell
   npm run start:dev
   ```
4. Open Swagger UI:
   - **REST API**: `http://localhost:3000/api/v1`
   - **Swagger Docs**: `http://localhost:3000/api/docs`
   - **WebSocket**: `ws://localhost:3000/bbm` (pass `{ auth: { token: "<JWT>" } }`)

## Scripts
- `npm run build` — Compile production build (`dist/`)
- `npm test` — Run Vitest unit tests
- `npm run lint` — Run oxlint
