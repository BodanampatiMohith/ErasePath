# ErasePath

ErasePath is a data-erasure control plane concept: discover personal data in a target database, map its relationships, produce a dependency-aware plan, require human approval, execute through workers, and independently verify that no residual data remains.

This repository starts that system with the implementation guide and supplied UI direction. The current UI is an interactive, local-only operator console. It does **not** connect to a customer database or execute erasure SQL.

## Current implementation

- Dark, glass-layered control-plane UI using the supplied ErasePath logo and design references.
- Responsive dashboard with guide-aligned schema counts: 9 tables, 52 columns, 8 declared relations, 2 inferred relations, and 17 PII candidates.
- Data Map with searchable/filterable React Flow topology, table inspector, and session-local approval of inferred links.
- Local-only source registration, request creation/approval, plan preview, and execution/verification/audit empty states.
- Express API with validated configuration, liveness/readiness endpoints, JWT access tokens, rotating refresh cookies, and role-protected organization-scoped routes.
- Platform Prisma schema for organizations, users, sources, scans, classifications, relationships, requests, pre-images, plans, executions, verification reports, and audit events.
- Data-source registration with AES-256-GCM credentials, host allowlisting, and a raw `mysql2` connector isolated from platform metadata.
- Atomic `information_schema` schema scans, deterministic PII rules, a shape-only FastAPI client, and human-gated inferred relationships.
- Express liveness/readiness endpoints at `GET /api/v1/health` and `GET /api/v1/ready`.
- Docker Compose definitions for platform MySQL, synthetic target MySQL, and Redis.
- Target MySQL schema and deterministic synthetic data seeder.

The supplied guide describes 13 parts, but the provided document ends during Part 6. Parts 1–6 backend code is present, but migrations and database-backed integration have not been exercised in this environment. Queue workers, dependency-ordered plan generation, target execution, serialized audit-chain persistence, SSE, and independent verification (later guide parts) remain unfinished. The UI remains a local demo console; its source/request/approval controls do not call the authenticated APIs yet.

## Stack and structure

- Frontend: React, TypeScript, Vite, React Router, TanStack Query, Zustand, Axios, React Flow, Dagre, and Lucide.
- API: Node.js, Express, TypeScript, Zod, Prisma, MySQL, Redis, JWT, Pino, Helmet, and CORS.
- Local services: MySQL 8 for platform and target databases, plus Redis 7.
- Target schema scans use the isolated raw `mysql2` connector and escaped metadata-derived identifiers. Target writes are not exposed; any future write path must preserve approval, idempotency, and least privilege.

```text
backend/
  prisma/           Platform metadata schema and demo seed
  src/config/       Environment, logging, database clients
  src/services/     Auth, sources, scans, PII classification
  src/routes/       Versioned API routes
  src/app.ts        Express app factory and health endpoints
  src/server.ts     Process entry point
frontend/
  src/app/          Route composition
  src/components/   Shared layout and UI primitives
  src/domain/       Typed schema and relationship fixtures
  src/features/     Dashboard, map, sources, requests, trust views
  src/services/     Centralized API client
target-db/
  schema.sql        Synthetic MySQL target schema
  generate-data.js  Reproducible Faker seed script
ml-service/
  app/              FastAPI classifier and shared feature mapping
  training/         Synthetic dataset, grouped evaluation, model training
docker-compose.yml  Local MySQL and Redis services
```

## Requirements

- Node.js 20.19+ (or 22.12+)
- Docker Desktop with Compose
- npm

## Local setup

From the repository root in PowerShell:

```powershell
Copy-Item .env.example .env
Copy-Item backend/.env.example backend/.env
npm install
docker compose up -d
```

Initialize the platform metadata database after the services are healthy:

```powershell
npm run db:generate --workspace @erasepath/backend
npm run db:migrate --workspace @erasepath/backend -- --name init
npm run db:seed --workspace @erasepath/backend
```

Development seed accounts are `admin@demo.test`, `operator@demo.test`, and `auditor@demo.test`; each uses `DemoPass#12345`. They are for a disposable local database only.

Start the API in one terminal:

```powershell
npm run dev:api
```

Start the frontend in another terminal:

```powershell
npm run dev
```

Open `http://localhost:5173`. The API liveness endpoint is `http://localhost:5000/api/v1/health`.

The target schema is initialized when the target MySQL volume is first created. To seed 200 synthetic users and related records after the database is healthy:

```powershell
npm run seed --workspace @erasepath/target-db
```

The seed is intentionally non-idempotent: a second run hits the schema's unique constraints rather than silently duplicating subjects. To rebuild the empty local demo databases, `docker compose down -v` removes **all local database volumes**, then `docker compose up -d` recreates them.

## PII classifier

The backend sends column names, SQL types, and aggregate shape statistics to the ML service. Raw sampled values stay in the Node process. The model and generated CSV are reproducible local artifacts, not committed training data.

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

This model currently underperforms the keyword baseline on these synthetic unseen-name groups, including more missed PII columns. Treat ML output as a weak proposal, not a safety signal; improve and re-evaluate it before any production use. These figures do not measure real-world schema performance.

## Validation

```powershell
npm run build
npm run lint
npm test
```

## Safety notes

- `.env.example` contains disposable local-only credentials. Replace them before any shared environment; never point this demo at real customer data.
- The UI's topology and request examples are synthetic fixtures. Local UI actions are held in browser memory and reset on reload.
- The API implements authentication, source registration, read-only schema scanning, and classification routes after the platform database is migrated. It does not generate or execute erasure plans.
- Compose starts empty local databases; Prisma migrations and the target seeder have to be run manually.
- FastAPI classification requires installing `ml-service/requirements.txt`, generating `training/dataset.csv`, training the model, and starting Uvicorn. Until available, backend scans fall back to rules.
- Do not deploy this repository or use it for production erasure until queue workers, plan generation, approval enforcement on the server, idempotent execution, audit integrity, and independent verification are implemented and reviewed.

## Design reference

The application follows the supplied ErasePath infrastructure-console screens: graphite surfaces, precise mono metadata, fine topology grid, lavender connection signals, and restrained translucent glass panels. The supplied `UI Design/` exports are reference artifacts; application code lives in the root workspaces.