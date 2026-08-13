# Taskflow — Task Management System

Aplikasi manajemen tugas pribadi untuk technical test **Kanggo Fullstack Web Developer**.

- Autentikasi JWT (access + refresh token rotation) dengan bcrypt
- CRUD tugas per user (ownership enforced), soft delete
- Filter status, live search judul, pagination server-side
- UI modern 2026: dark mode, kanban drag-and-drop, glassmorphism
- Hexagonal architecture di backend (replika pola dari proyek referensi)
- Swagger UI di `/docs`, Postman collection, unit + integration tests
- Docker Compose (MySQL + API + frontend)

## Stack

| Layer | Pilihan |
|---|---|
| Backend | Node.js 22, Express 4, TypeScript, Drizzle ORM, MySQL 8, Zod, Pino, Vitest |
| Frontend | React 19, Vite, Tailwind CSS v4, TanStack Query, React Router 7, axios, dnd-kit |
| Auth | JWT access (15m) + opaque refresh (7d, SHA-256 di DB, family revoke on reuse) |
| Docs | OpenAPI 3 + swagger-ui-express |

## Struktur

```
project/
├── backend/          Express API (hexagonal)
├── frontend/         React SPA
├── docker-compose.yml
├── scripts/smoke-test.sh
├── ARCHITECTURE.md
└── README.md
```

## Menjalankan dengan Docker

```bash
cp backend/.env.example backend/.env   # opsional
docker compose up --build
```

| Layanan | URL |
|---|---|
| Frontend | http://localhost:8051 |
| API | http://localhost:3051 |
| Swagger | http://localhost:3051/docs |
| Health | http://localhost:3051/api/health |
| MySQL (host) | `localhost:3307` (container 3306) |

User seed:

| Email | Password |
|---|---|
| `demo@kanggo.test` | `demo1234` |

Smoke test (butuh `curl`):

```bash
chmod +x scripts/smoke-test.sh
./scripts/smoke-test.sh
```

## Menjalankan lokal

### Backend

Butuh MySQL 8 yang bisa diakses.

```bash
cd backend
cp .env.example .env          # set DATABASE_URL & JWT_SECRET
npm install
# buat database: CREATE DATABASE task_management;
npm run db:migrate
npm run db:seed
npm run local                 # http://localhost:3051
```

### Frontend

```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173 (proxy /api → :3051)
```

## Scripts

| Perintah | Keterangan |
|---|---|
| `npm test` (root) | Jalankan test backend + frontend |
| `npm run build` (root) | Build kedua sisi |
| `backend: npm run db:migrate` | Terapkan migrasi Drizzle |
| `backend: npm run db:seed` | Seed demo user + ~30 task |
| `frontend: npm run dev` | Vite HMR |

## Endpoint API

Semua route kecuali `/api/auth/register|login|refresh|logout` dan `/api/health` membutuhkan `Authorization: Bearer <access_token>`.

| Method | Path | Catatan |
|---|---|---|
| POST | `/api/auth/register` | name, email, password → token pair |
| POST | `/api/auth/login` | email, password → token pair |
| POST | `/api/auth/refresh` | rotasi refresh token |
| POST | `/api/auth/logout` | revoke (idempoten) |
| GET | `/api/auth/me` | profil |
| GET | `/api/tasks` | `?status=&search=&page=&limit=` |
| GET | `/api/tasks/stats` | hitungan per status |
| POST | `/api/tasks` | create |
| PUT | `/api/tasks/:id` | update |
| PATCH | `/api/tasks/:id/status` | update status (kanban) |
| DELETE | `/api/tasks/:id` | soft delete |
| GET | `/api/health` | healthcheck |
| GET | `/docs` | Swagger UI |

### Format respons

Sukses:

```json
{ "success": true, "data": {}, "meta": { "page": 1, "limit": 20, "total": 12, "total_pages": 1 } }
```

Gagal:

```json
{
  "success": false,
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "request_id": "…",
  "details": { "issues": [{ "field": "title", "message": "title is required" }] }
}
```

Kirim `Accept-Language: id` untuk pesan bahasa Indonesia.

## Tests

Pola tetap: **1 positive + 3 negative** per endpoint/komponen.

```bash
cd backend && npm test     # 60 tests
cd frontend && npm test    # 24 tests
```

- Backend: Vitest + fake repository + supertest (tanpa MySQL)
- Frontend: Vitest + React Testing Library + MSW

## Dokumentasi API

- Swagger UI: http://localhost:3051/docs
- OpenAPI JSON: http://localhost:3051/openapi.json
- Postman: [backend/static/postman.collection.json](backend/static/postman.collection.json)
- Schema SQL: [backend/database/schema.sql](backend/database/schema.sql)

## Catatan desain

Keputusan arsitektur (idempotensi auth refresh, ownership, layering) ada di [ARCHITECTURE.md](ARCHITECTURE.md).

## Video demo dan screenshot aplikasi

[Google Drive](https://drive.google.com/drive/folders/1SfrtfENkfXFobwsAGMFj0dKwusM_lT1_?usp=drive_link)