<div align="center">

<img src="UI%20Design/logo.png" alt="ErasePath Logo" width="88" />

# ErasePath

**Dependency-Aware Data-Erasure Control Plane**

*Discover personal data, map relational topology, generate topologically sorted erasure plans, enforce human approval, execute via BullMQ workers, verify zero residual data, and seal every step in a hash-chained audit ledger.*

<p>
  <a href="#quick-start"><img src="https://img.shields.io/badge/Quick_Start-▶-7C6FF6?style=for-the-badge" alt="Quick Start" /></a>
  <a href="#instant-demo-mode"><img src="https://img.shields.io/badge/Demo_Mode-No_Backend_Needed-A9A0FF?style=for-the-badge" alt="Demo Mode" /></a>
  <a href="#architecture"><img src="https://img.shields.io/badge/Architecture-Control_Plane-2B2938?style=for-the-badge" alt="Architecture" /></a>
  <a href="#api-reference"><img src="https://img.shields.io/badge/API_Docs-/api/v1-2B2938?style=for-the-badge" alt="API Reference" /></a>
  <a href="#pii-classifier"><img src="https://img.shields.io/badge/ML_Classifier-FastAPI-2B2938?style=for-the-badge" alt="ML Classifier" /></a>
  <a href="#validation"><img src="https://img.shields.io/badge/Validation-Build_&_Tests-2B2938?style=for-the-badge" alt="Validation" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.8%20%2F%206.0-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Express-4.21-1B1B1D?style=flat-square&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/Prisma-6.12-2D3748?style=flat-square&logo=prisma&logoColor=white" alt="Prisma" />
  <img src="https://img.shields.io/badge/MySQL-8.0-4479A1?style=flat-square&logo=mysql&logoColor=white" alt="MySQL 8" />
  <img src="https://img.shields.io/badge/Redis-7-DC382D?style=flat-square&logo=redis&logoColor=white" alt="Redis 7" />
  <img src="https://img.shields.io/badge/BullMQ-5.49-FF5733?style=flat-square" alt="BullMQ" />
  <img src="https://img.shields.io/badge/FastAPI-ML_Service-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
</p>

</div>

---

## Overview

ErasePath bridges PII discovery and verifiable database erasure. Instead of brittle ad-hoc `DELETE` scripts that break foreign-key constraints or leave orphaned personal records behind, ErasePath coordinates the full erasure lifecycle through an audited, role-gated control plane.

```mermaid
flowchart LR
  A["1. Scan & Classify<br/>information_schema + Rules/ML"] --> B["2. Data Map<br/>FKs + Human-Gated Inferred Links"]
  B --> C["3. Topological Plan<br/>Dependency-Ordered Steps"]
  C --> D["4. Admin Approval<br/>RBAC Gate + Pre-Image Hash"]
  D --> E["5. BullMQ Execution<br/>DELETE / ANONYMIZE"]
  E --> F["6. Verify & Audit<br/>Zero-Residual Check + SHA-256 Chain"]
```

---

## Key Capabilities

| Layer | Capabilities |
| :--- | :--- |
| **Discovery & Classification** | Isolated raw `mysql2` connector with AES-256-GCM encrypted credentials, host allowlisting, atomic `information_schema` scans, deterministic PII rules, and shape-only ML classification (`ml-service`). |
| **Topology & Planning** | React Flow + Dagre interactive Data Map with human-reviewed inferred relationships and topological foreign-key sorting (`plan.service.ts`) generating ordered `DELETE` / `ANONYMIZE` `PlanStep` rows. |
| **Execution & Integrity** | Salted SHA-256 pre-image snapshots (`preimage.service.ts`), Redis-backed BullMQ execution worker (`worker.ts`), and post-erasure verification (`verification.service.ts`) confirming zero residual subject data. |
| **Security & Auditability** | JWT access tokens, rotating `HttpOnly` refresh cookies, organization-scoped RBAC (`ADMIN`, `OPERATOR`, `AUDITOR`), rate limiting, and per-org SHA-256 hash-chained audit events (`audit.service.ts`). |
| **Operator Console & Demo Mode** | Dark glass-layered React 19 UI wired to live `/api/v1` endpoints, with automatic `/health` detection and built-in **Demo Mode** when running without Docker or the backend. |

---

## Architecture

```text
ErasePath/
├── backend/                  Express + TypeScript control-plane API & BullMQ worker
│   ├── prisma/               Platform MySQL schema & demo seed (org, users, audit, plans)
│   └── src/
│       ├── config/           Zod env validation, Pino logger, Prisma & Redis clients
│       ├── connectors/       Isolated raw mysql2 target connector
│       ├── middleware/       JWT authentication, RBAC guards, rate limiters
│       ├── routes/           /auth, /users, /sources, /requests, /verify, /audit
│       ├── services/         Scan, PII rules/ML client, plan, preimage, worker, verify, audit
│       ├── utils/            AES-256-GCM encryption & structured error handling
│       ├── app.ts            Express app factory + /health & /ready probes
│       └── server.ts         HTTP server & BullMQ worker bootstrap
├── frontend/                 React 19 + Vite operator console
│   └── src/
│       ├── app/              Protected routing & API health/demo-mode bootstrap
│       ├── components/       AppShell navigation, branding, status badges
│       ├── domain/           Typed schema & relationship fixtures for Demo Mode
│       ├── features/         Auth, Dashboard, Data Map, Sources, Requests, Executions, Verification, Audit
│       └── services/         Axios client with Bearer injection & 401 refresh rotation
├── target-db/                Synthetic MySQL 8 target database schema & Faker seeder
├── ml-service/               FastAPI PII shape classifier & training/evaluation pipeline
└── docker-compose.yml        Local Platform MySQL (3307), Target MySQL (3308), Redis (6379)
```

---

## Quick Start

### Prerequisites

- **Node.js** `20.19+` or `22.12+` and **npm**
- **Docker Desktop** with Compose *(optional — only needed for full-stack mode)*
- **Python** `3.10+` *(optional — only needed for the FastAPI PII classifier)*

### Instant Demo Mode

Explore the complete operator console with synthetic fixture data — **no Docker, MySQL, or backend required**:

```powershell
npm install
npm run dev
```

Open **`http://localhost:5173`**. When the API at `http://localhost:5000` is offline, the frontend automatically boots into **Demo Mode** (or you can select **Open demo** on `/login`).

---

### Full Local Stack (Docker + API + Worker + Frontend)

<details open>
<summary><strong>Step 1 — Configure environment & start infrastructure</strong></summary>

```powershell
Copy-Item .env.example .env
Copy-Item backend/.env.example backend/.env
npm install
docker compose up -d
```

</details>

<details open>
<summary><strong>Step 2 — Initialize & seed the platform metadata database</strong></summary>

```powershell
npm run db:generate --workspace @erasepath/backend
npm run db:migrate --workspace @erasepath/backend -- --name init
npm run db:seed --workspace @erasepath/backend
```

| Role | Email | Password | Access Scope |
| :--- | :--- | :--- | :--- |
| `ADMIN` | `admin@demo.test` | `DemoPass#12345` | Full control plane, approvals, user management, audit |
| `OPERATOR` | `operator@demo.test` | `DemoPass#12345` | Sources, scans, requests, plan analysis, executions, verification |
| `AUDITOR` | `auditor@demo.test` | `DemoPass#12345` | Read-only access to the hash-chained audit ledger |

> *Demo credentials are for a disposable local database only.*

</details>

<details open>
<summary><strong>Step 3 — Seed the synthetic target database (200 subjects)</strong></summary>

`target-db/schema.sql` initializes automatically when the `target-db` container volume is created. Once healthy, populate synthetic customer records:

```powershell
npm run seed --workspace @erasepath/target-db
```

> The seeder is intentionally non-idempotent. To reset all local database volumes cleanly:
> `docker compose down -v` followed by `docker compose up -d`.

</details>

<details open>
<summary><strong>Step 4 — Start the API, worker, and frontend</strong></summary>

Terminal 1 (Express API + BullMQ worker on `http://localhost:5000`):

```powershell
npm run dev:api
```

Terminal 2 (Vite dev server on `http://localhost:5173`):

```powershell
npm run dev
```

</details>

---

## API Reference

All endpoints are mounted under `/api/v1`:

| Group | Endpoints | Description |
| :--- | :--- | :--- |
| **Health** | `GET /health`, `GET /ready` | Liveness probe and MySQL/Redis readiness check |
| **Auth & Users** | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`, `POST /users` | Auth lifecycle, rotating refresh cookies, and `ADMIN` user provisioning |
| **Sources & Scans** | `GET/POST /sources`, `GET/DELETE /sources/:id`, `POST /sources/:id/test`, `POST /sources/:id/scan`, `GET /sources/:id/scan/:scanId` | Register target databases, test connectivity, and run async schema scans |
| **Schema & Map** | `GET /sources/:id/tables`, `GET /sources/:id/tables/:tableId`, `GET /sources/:id/relations`, `PATCH /sources/:id/columns/:columnId/classification`, `POST /sources/:id/relations/:relationId/approve` | Inspect scanned tables/columns, override PII tags, and approve inferred FK links |
| **Requests & Execution** | `GET/POST /requests`, `GET /requests/:id`, `POST /requests/:id/analyze`, `POST /requests/:id/approve`, `POST /requests/:id/execute` | Create requests, compute topological plans, `ADMIN` approval, and queue BullMQ execution |
| **Verification** | `GET /verify/:requestId`, `POST /verify/:requestId` | Re-scan target tables against pre-image hashes and store verification reports |
| **Audit Ledger** | `GET /audit` | Cursor-paginated per-org SHA-256 hash-chained audit events (`ADMIN`, `AUDITOR`) |

---

## PII Classifier

The Node backend sends only column names, SQL types, and aggregate shape statistics to `ml-service`—raw sampled rows never leave the Node process. If `ml-service` is offline, scans automatically fall back to deterministic rules.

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

> [!NOTE]
> **Latest grouped held-out benchmark (synthetic dataset):**
> - **Rule baseline**: `precision=0.857`, `recall=0.833`, `macro-F1=0.834` (`30/307` PII columns missed)
> - **ML classifier**: `precision=0.573`, `recall=0.605`, `macro-F1=0.565` (`85/307` PII columns missed)
>
> Treat ML predictions as a weak proposal alongside human review rather than a standalone safety signal.

---

## Validation

Run build, linting/typechecking, and backend unit tests from the repository root:

```powershell
npm run build
npm run lint
npm test
```

---

## Safety & Design Notes

> [!WARNING]
> - `.env.example` and `backend/.env.example` contain disposable local-only credentials. Replace all secrets and encryption keys before any shared deployment, and **never** connect this local demo setup to real customer data.
> - **Demo Mode** operates solely in browser memory on synthetic fixtures and resets on reload.
> - Review database backups, least-privilege target credentials, approval policies, and audit retention before operating outside a disposable sandbox.

The UI follows the supplied ErasePath infrastructure-console aesthetic: graphite surfaces, monospace metadata, fine topology grids, lavender connection signals, and restrained translucent glass panels. Reference exports live in [`UI Design/`](UI%20Design/).

---

<div align="center">

[![Back to Top](https://img.shields.io/badge/Back_to_Top-↑-7C6FF6?style=for-the-badge)](#erasepath)

</div>
