# ErasePath

ErasePath is a dependency-aware data-erasure control plane: discover personal data in a target MySQL database, map declared and inferred relationships, generate a topologically ordered erasure plan, enforce human approval, execute erasure steps through a Redis-backed worker queue, independently verify zero residual data against salted pre-image hashes, and record a per-organization chained SHA-256 audit ledger.

The frontend supports both **live API mode** (authenticated against the Express + Prisma + BullMQ backend) and **Demo Mode** (automatically activated when the backend is offline, or selectable on the sign-in screen, using synthetic fixture data in browser memory).

## Current implementation

### Backend (`backend/`)
- **Auth & RBAC**: Express API with validated environment configuration (`zod`), JWT access tokens, rotating refresh cookies, rate limiting, and role-protected organization-scoped routes (`ADMIN`, `OPERATOR`, `AUDITOR`).
- **Platform metadata (`prisma/`)**: MySQL schema for organizations, users, data sources, scans, classifications, relationships, erasure requests, pre-images, plan steps, executions, verification reports, and chained audit events.
- **Data sources & schema discovery**: AES-256-GCM encrypted credentials, host allowlisting, and an isolated raw `mysql2` connector that runs atomic `information_schema` scans, deterministic PII rule matching, and shape-only classification requests to the optional FastAPI ML service.
- **Dependency-ordered planning & execution**:
  - `plan.service.ts`: Topological foreign-key sort that produces dependency-ordered `PlanStep` rows (`DELETE` / `ANONYMIZE`).
  - `preimage.service.ts`: Captures salted SHA-256 pre-image snapshots prior to execution.
  - `worker.ts`: BullMQ queue and worker started on server boot to execute approved erasure steps against the target database.
- **Verification & tamper-evident audit**:
  - `verification.service.ts`: Re-scans target tables and compares against stored pre-image hashes to confirm no residual subject data remains.
  - `audit.service.ts`: Appends per-organization SHA-256 hash-chained audit events inside database transactions with row locking.
- **Health probes**: Liveness and readiness endpoints at `GET /api/v1/health` and `GET /api/v1/ready`.

### Frontend (`frontend/`)
- **Auth & Demo Mode**: Sign-in screen (`/login`) with automatic `/health` detection, in-memory JWT storage with automatic 401 refresh-cookie renewal, and a one-click (or automatic offline fallback) **Demo Mode** banner in the shell.
- **Dashboard**: Live organization metrics (sources, scanned tables, relations, requests) with demo fixture fallback.
- **Data Map**: Interactive React Flow + Dagre schema topology graph, table/column PII inspector, search/filtering, and persisted approval/rejection of inferred relationships.
- **Control-plane workflows**: Wired pages for Data Sources (registration, connection test, scan trigger), Erasure Requests (create, analyze, approve, execute), Executions, Verification reports, and paginated Audit ledger.

### Synthetic Target & ML Classifier (`target-db/`, `ml-service/`)
- **Target database**: Synthetic MySQL 8 schema (`target-db/schema.sql`) and reproducible Faker seeder (`target-db/generate-data.js`) for 200 synthetic subjects.
- **PII classifier**: FastAPI service (`ml-service/app/`) accepting column names, SQL types, and aggregate shape statistics (raw sampled values stay inside the Node backend).

## Stack and structure

- **Frontend**: React 19, TypeScript, Vite, React Router, TanStack Query, Zustand, Axios, React Flow (`@xyflow/react`), Dagre, Lucide, and `oxlint`.
- **Backend**: Node.js, Express, TypeScript, Zod, Prisma, MySQL (`mysql2`), Redis (`ioredis`), BullMQ, JWT, Pino, Helmet, CORS, and Vitest.
- **ML Service**: Python, FastAPI, Uvicorn, scikit-learn.
- **Local services**: MySQL 8 (platform DB on port `3307`, target DB on port `3308`) and Redis 7 (`6379`) via Docker Compose.

```text
backend/
  prisma/                 Platform metadata schema and demo seed
  src/
    config/               Environment, logging, Prisma & Redis clients
    connectors/           Isolated raw mysql2 target connector
    middleware/           JWT auth, RBAC, and rate limiting
    routes/               auth, users, sources, requests, verify, audit
    services/             Scan, PII rules/ML client, plan, preimage, worker, verify, audit
    utils/                AES-256-GCM crypto and error handling
    app.ts                Express app factory and health/ready probes
    server.ts             HTTP server and BullMQ worker entry point
frontend/
  src/
    app/                  Route composition and auth/health bootstrap
    components/           AppShell layout and shared UI primitives
    domain/               Typed schema and relationship demo fixtures
    features/             Auth, Dashboard, Data Map, Sources, Requests, Executions, Verification, Audit
    services/             Axios client with Bearer + refresh-token interceptor
target-db/
  schema.sql              Synthetic MySQL target schema
  generate-data.js        Reproducible Faker seed script
ml-service/
  app/                    FastAPI classifier and shared feature mapping
  training/               Synthetic dataset, grouped evaluation, model training
docker-compose.yml        Local platform MySQL, target MySQL, and Redis
```

## API overview

All API routes are mounted under `/api/v1`:

- `GET /health`, `GET /ready` — Liveness and MySQL/Redis readiness probes.
- `/auth`, `/users` — Login, refresh-cookie rotation, logout, and user management.
- `/sources` — Register/test/delete data sources, trigger schema scans, inspect scan results, and approve/reject inferred relationships.
- `/requests` — Create erasure requests, trigger plan analysis (`POST /:id/analyze`), approve (`POST /:id/approve`), and enqueue execution (`POST /:id/execute`).
- `/verify/:requestId` — Run and inspect post-erasure verification reports.
- `/audit` — Cursor-paginated hash-chained audit ledger (`ADMIN`, `AUDITOR`).

## Requirements

- Node.js 20.19+ (or 22.12+) and npm
- Docker Desktop with Compose (optional if exploring Frontend Demo Mode only)
- Python 3.10+ (optional, for the FastAPI PII classifier)

## Local setup

### 1. Quick UI preview (Demo Mode — no backend or Docker required)

```powershell
npm install
npm run dev
```

Open `http://localhost:5173`. If the API at `http://localhost:5000` is unreachable, the app automatically enters **Demo Mode** (or click **Open demo** on `/login`).

### 2. Full stack with Docker, API, and Worker

From the repository root in PowerShell:

```powershell
Copy-Item .env.example .env
Copy-Item backend/.env.example backend/.env
npm install
docker compose up -d
```

Initialize the platform metadata database after the Docker services are healthy:

```powershell
npm run db:generate --workspace @erasepath/backend
npm run db:migrate --workspace @erasepath/backend -- --name init
npm run db:seed --workspace @erasepath/backend
```

Development seed accounts are `admin@demo.test`, `operator@demo.test`, and `auditor@demo.test`; each uses `DemoPass#12345` (for a disposable local database only).

Start the API and execution worker in one terminal:

```powershell
npm run dev:api
```

Start the frontend in another terminal:

```powershell
npm run dev
```

Open `http://localhost:5173`. The API liveness endpoint is `http://localhost:5000/api/v1/health`.

### 3. Seed the synthetic target database

`target-db/schema.sql` is applied when the target MySQL volume is first created. To seed 200 synthetic users and related records after `erasepath-target-db` is healthy:

```powershell
npm run seed --workspace @erasepath/target-db
```

The seed is intentionally non-idempotent: a second run hits the schema's unique constraints rather than duplicating subjects. To reset all local databases, `docker compose down -v` removes **all local database volumes**, then `docker compose up -d` recreates them.

## PII classifier (`ml-service`)

The backend sends column names, SQL types, and aggregate shape statistics to the ML service while keeping raw sampled values in the Node process. If `ml-service` is not running, backend scans fall back to deterministic rules.

```powershell
Set-Location ml-service
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python training/make_dataset.py
python training/train.py
python training/evaluate.py
uvicorn app.main:app --port 8000
```

Latest grouped held-out run from the seeded synthetic dataset:

```text
baseline   precision=0.857 recall=0.833 macro-F1=0.834
           PII columns missed (false negatives): 30/307
ml         precision=0.573 recall=0.605 macro-F1=0.565
           PII columns missed (false negatives): 85/307
```

This model currently underperforms the keyword baseline on these synthetic unseen-name groups. Treat ML output as a weak proposal, not a safety signal, and re-train/evaluate on representative schemas before any production use.

## Validation

```powershell
npm run build
npm run lint
npm test
```

## Safety notes

- `.env.example` and `backend/.env.example` contain disposable local-only credentials. Replace all secrets and encryption keys before any shared environment, and never point this local demo setup at real customer data.
- Demo Mode runs solely in browser memory using synthetic fixtures and resets on reload.
- Compose starts empty platform databases; Prisma migrations (`db:migrate`), platform seeding (`db:seed`), and target seeding (`@erasepath/target-db`) must be run manually.
- Review database backup, least-privilege target credentials, approval policies, and audit retention before using ErasePath outside a disposable sandbox.

## Design reference

The application follows the supplied ErasePath infrastructure-console screens: graphite surfaces, precise mono metadata, fine topology grid, lavender connection signals, and restrained translucent glass panels. The `UI Design/` exports are reference artifacts; application code lives in the root workspaces.
