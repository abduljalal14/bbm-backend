# BBM Backend (NestJS + TypeORM + MySQL + HTTP Sync)

Clean Modular Monolith backend for **`bbm-client`** (React Native), optimized for **Hostinger Unlimited Web Hosting (Node.js 22/24 Web App)** — zero VPS, zero inbound WebSocket, and uses built-in **MySQL**.

## Architecture Overview
- **Framework**: NestJS v12 (TypeScript ESM, Node.js `>= 22.22.3`)
- **Database**: **MySQL** (`mysql2` + TypeORM, `utf8mb4` for full emoji support)
- **Near-Realtime Sync**: `GET /api/v1/sync/poll` (Adaptive HTTP Sync for new messages, **PING!!!**, **D/R** receipts, retracted messages, and MySQL-backed online presence — works over plain HTTPS on Hostinger)
- **Rate-Limit**: Built-in in-memory `PING!!!` rate-limiting (optional external Redis via `REDIS_ENABLED=true`)
- **API Docs**: Swagger / OpenAPI at `/api/docs`

## Deploy ke Hostinger Unlimited Web Hosting (Node.js Web App)
1. Buat database **MySQL** di **hPanel → Databases → Management** dan catat host, nama DB, username, serta password.
2. Di **hPanel → Websites → Node.js Web App**:
   - **Node.js version**: `22` (≥ 22.22.3) atau `24` (≥ 24.15)
   - **Build command**: `npm run build`
   - **Entry file**: `dist/main.js`
3. Set Environment Variables di hPanel:
   ```env
   NODE_ENV=production
   CORS_ORIGIN=*
   DB_HOST=localhost
   DB_PORT=3306
   DB_USERNAME=<mysql_user_hpanel>
   DB_PASSWORD=<mysql_pass_hpanel>
   DB_DATABASE=<mysql_db_hpanel>
   DB_SSL=false
   DB_SYNCHRONIZE=true
   REDIS_ENABLED=false
   JWT_SECRET=<random-long-secret>
   JWT_REFRESH_SECRET=<random-long-refresh-secret>
   ```
4. Verifikasi setelah deploy:
   - Health check: `https://domain-anda.com/api/v1/health` → `"database": "up"`
   - Swagger UI: `https://domain-anda.com/api/docs`
   - Di `bbm-client` (layar Login → *Ubah NestJS Server URL*), isi `https://domain-anda.com/api/v1`.

## Local Development
```powershell
copy .env.example .env
docker compose up -d   # starts MySQL 8.4 on port 3306 (or use your local MySQL)
npm run start:dev
```

## Scripts
- `npm run build` — Compile production build (`dist/main.js`)
- `npm run start:prod` — Run `node dist/main.js`
- `npm test` — Run Vitest unit tests
