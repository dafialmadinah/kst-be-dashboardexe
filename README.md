# KST UB Core System Backend

Backend Core System untuk project **Sistem Informasi Terintegrasi KST UB: Core System & Executive Dashboard**. Service ini milik Kelompok 1 sebagai pusat sistem, bukan backend detail milik masing-masing KST.

Backend ini menangani auth, user management, RBAC, KST registry, API gateway ke backend KST lain, executive dashboard, master data agregat, dan audit log.

## Tech Stack

- Node.js, Express.js, TypeScript
- PostgreSQL, Prisma ORM
- JWT access token, refresh token HTTP-only cookie
- Zod, bcrypt
- Swagger/OpenAPI
- Jest + Supertest
- ESLint + Prettier
- Helmet, CORS, Express Rate Limit
- Pino logging

## Setup

```bash
cp .env.example .env
docker compose up -d postgres
npm install
npm run prisma:migrate
npm run prisma:seed
npm run dev
```

Server berjalan di:

```text
http://localhost:3000
```

Swagger:

```text
http://localhost:3000/docs
```

## Environment

Contoh `.env` sudah tersedia di `.env.example`.

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/kst_core?schema=public
JWT_ACCESS_SECRET=change-this-access-secret
JWT_REFRESH_SECRET=change-this-refresh-secret
CORS_ORIGIN=http://localhost:3000,http://localhost:3001,http://localhost:5173
GATEWAY_TIMEOUT_MS=5000
```

## Database

Jalankan PostgreSQL:

```bash
docker compose up -d postgres
```

Migrasi dan seed:

```bash
npm run prisma:migrate
npm run prisma:seed
```

Reset database:

```bash
npm run db:reset
```

## Seed Accounts

| Username | Password | Role |
| --- | --- | --- |
| `admin` | `admin123` | `SUPER_ADMIN` |
| `management` | `management123` | `MANAGEMENT` |
| `budi` | `budi123` | `NONE`, `kst1 VIEWER`, `kst2 ADMIN`, `kst3 VIEWER` |

KST registry seed:

- `kst1` -> `http://localhost:8081`
- `kst2` -> `http://localhost:8082`
- `kst3` -> `http://localhost:8083`

## Contoh Login

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

Gunakan `accessToken` dari response:

```bash
curl http://localhost:3000/auth/me \
  -H "Authorization: Bearer <accessToken>"
```

Refresh token dikirim sebagai HTTP-only cookie bernama `refresh_token`.

## Contoh Gateway

Ambil contract semua KST active:

```bash
curl http://localhost:3000/contract \
  -H "Authorization: Bearer <accessToken>"
```

Proxy data KST2:

```bash
curl "http://localhost:3000/kst2/data/penelitian/count?filter=completed" \
  -H "Authorization: Bearer <accessToken>"
```

Write data KST2:

```bash
curl -X PUT http://localhost:3000/kst2/data/penelitian/1 \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -d '{"status":"completed"}'
```

## Role

Global role:

- `SUPER_ADMIN`: semua endpoint
- `MANAGEMENT`: dashboard, contract, read data KST, tidak boleh write user/KST/data
- `NONE`: akses mengikuti role per KST

Role per KST:

- `ADMIN`: read, write, delete data KST/master data miliknya
- `OPERATOR`: read dan write, tidak boleh delete
- `VIEWER`: read only

JWT access token berisi:

```json
{
  "sub": "user uuid",
  "username": "admin",
  "name": "Administrator",
  "globalRole": "SUPER_ADMIN",
  "roles": {
    "kst2": ["ADMIN"]
  },
  "iss": "kst-core-system",
  "aud": "kst-dashboard"
}
```

## Endpoint Utama

Auth:

- `POST /auth/login`
- `POST /auth/logout`
- `POST /auth/refresh`
- `GET /auth/me`

Users/RBAC:

- `GET /users`
- `GET /users/:id`
- `POST /users`
- `PUT /users/:id`
- `DELETE /users/:id`
- `GET /roles`

KST Registry:

- `GET /ksts`
- `GET /ksts/:id`
- `POST /ksts`
- `PUT /ksts/:id`
- `DELETE /ksts/:id`

Gateway:

- `GET /contract`
- `GET /:kstId/contract`
- `GET /:kstId/health`
- `GET /:kstId/data/*`
- `POST /:kstId/data/*`
- `PUT /:kstId/data/*`
- `PATCH /:kstId/data/*`
- `POST /:kstId/query`

Dashboard:

- `GET /dashboard/summary`
- `GET /dashboard/kpi`
- `GET /dashboard/trends`

Master data:

- `/master/projects`
- `/master/partners`
- `/master/products`
- `/master/research-outputs`
- `/master/sustainability-indicators`

Audit:

- `GET /audit-logs`
- `GET /audit-logs/:id`

Semua response memakai format standar:

```json
{
  "timestamp": "2026-05-07T08:20:45.000Z",
  "response": {}
}
```

Error:

```json
{
  "timestamp": "2026-05-07T08:20:45.000Z",
  "response": null,
  "error": {
    "code": 400,
    "message": "Pesan error"
  }
}
```

## Scripts

```bash
npm run dev
npm run build
npm start
npm run lint
npm run format
npm test
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run db:reset
```

## Testing

Pastikan database sudah dimigrate dan diseed, lalu:

```bash
npm test
```

Test minimal mencakup auth, users, KST registry, dan gateway authorization.

## Struktur Folder

```text
backend/
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── seed.ts
├── src/
│   ├── app.ts
│   ├── server.ts
│   ├── config/
│   ├── common/
│   ├── modules/
│   └── routes.ts
├── tests/
├── docker-compose.yml
├── Dockerfile
├── package.json
└── README.md
```
