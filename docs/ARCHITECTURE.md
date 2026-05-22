# Architecture

## System Shape

Operatus starts as a modular monolith because the product needs fast iteration, strong transactional consistency and a small team-friendly deployment path. Each domain module owns its controllers, services and persistence rules. The seams are intentionally clean so high-volume modules can later become services:

- Messaging worker: WhatsApp, Telegram, email ingestion and reply dispatch.
- Integration sync worker: CRM, Sheets, POS, bank and document polling/webhooks.
- AI orchestration worker: long-running plans, approval workflows and summaries.
- Reporting worker: scheduled financial and operational reports.

## Data Model

Every business object is scoped by `businessId`. Memberships connect users to multiple businesses with a role per business. Customer memory is stored on `Customer.memory` and must only be used inside the active tenant context.

Main aggregates:

- Business: tenant, locale, currency, subscription.
- User + Membership: identity, role and multi-business access.
- Integration: provider, status, scopes and encrypted credential envelope.
- Conversation + Message: channel history and AI-generated reply tracking.
- Invoice + Expense: revenue, payment status and profit analysis.
- Product + PurchaseOrder: stock control and replenishment approvals.
- Task: team execution queue.
- AuditLog + Notification: trust layer and realtime operator feedback.

## Security Model

- JWT access tokens expire quickly.
- Refresh tokens are stored hashed and can be revoked per session.
- RBAC gates sensitive endpoints.
- API is protected by Helmet, CORS allowlist and throttling.
- Webhook endpoints should add provider signature verification before production credentials are enabled.
- Integration credentials must be envelope-encrypted with KMS before real customer use.
- AI prompts include only tenant-scoped, minimally necessary context.

## Scaling Plan

At tens of thousands of businesses:

- Partition hot tables by `businessId` or time where needed.
- Move webhook ingestion to queue-first workers.
- Add Redis cache for dashboard summaries and integration state.
- Use read replicas for reports.
- Isolate enterprise tenants with dedicated schemas or clusters.
- Add per-tenant AI rate budgets and queue backpressure.
