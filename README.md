# Operatus

Autonomous AI operator for small and mid-sized businesses. Operatus connects messengers, CRM, banking, Google Workspace, cash registers, email and documents, then automates routine business operations with tenant-scoped memory, approvals, audit logs and role-based access.

## What Is Included

- `apps/api`: NestJS API with JWT + refresh sessions, RBAC, Prisma/PostgreSQL, Redis-ready queues, Swagger, rate limiting, webhooks, AI operator, billing, inventory, reporting, audit and realtime gateway.
- `apps/web`: Next.js + TypeScript SaaS console with onboarding, dashboard, integrations, AI assistant, billing, team roles, dark/light theme and responsive UI.
- `packages/shared`: shared product contracts and role/integration types.
- `infra/k8s`: Kubernetes deployment, services and ingress manifests.
- `docker-compose.yml`: local PostgreSQL, Redis, API and web runtime.

## Demo Account

- Email: `owner@operatus.ai`
- Password: `OperatusDemo!2026`

## Local Launch

1. Copy environment values:

```bash
cp .env.example .env
```

2. Install dependencies:

```bash
npm install
```

3. Start infrastructure:

```bash
docker compose up -d postgres redis
```

4. Prepare database:

```bash
npm run db:migrate
npm run db:seed
```

5. Start apps:

```bash
npm run dev
```

Web runs at `http://localhost:3000`, API at `http://localhost:4000/v1`, Swagger at `http://localhost:4000/docs`.

## Architecture

Operatus is a modular monolith designed to split into services only where load or ownership demands it. The current boundaries are already service-shaped: auth, tenancy, customer memory, conversations, AI operator, integrations, billing, inventory, tasks, reports, notifications and audit.

Core production properties:

- Multi-tenant isolation by `businessId` on all operational tables.
- RBAC roles: `OWNER`, `MANAGER`, `EMPLOYEE`.
- Short-lived JWT access tokens and hashed refresh-token sessions.
- Tenant-scoped customer memory and conversation summaries.
- Human approval pattern for irreversible financial and external actions.
- Audit logs for AI runs, integration events and sensitive operations.
- Redis/BullMQ foundation for message processing, reminders, reports and sync jobs.
- WebSocket gateway for realtime updates.
- Postgres as the source of truth; Redis for queues, cache and fanout.

## Deployment

For a production launch:

- Use managed PostgreSQL with PITR backups.
- Use managed Redis with persistence enabled.
- Store secrets in Kubernetes secrets or a cloud secret manager.
- Run database migrations as a release job before API rollout.
- Put API behind WAF/rate limiting and TLS ingress.
- Enable OpenTelemetry, structured logs and alerting on queue failures.
- Create separate worker deployments for long-running BullMQ jobs when message volume grows.

## Product Roadmap

See [docs/ROADMAP.md](docs/ROADMAP.md).
