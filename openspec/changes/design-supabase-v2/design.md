# Design

## Context
One La Fortuna project. Keep purok as geography only. Residents request online without accounts or walk in. Staff check ID at the office. No public uploads, online settlement, leaders or attendance checks.

## Goals / Non-Goals
One authoritative price, traceable cash receipts and issuance; no partial payments. Import approved business records separately from roles and credentials.

## Decisions
Use the default Supabase public API with explicit grants and RLS; store tracking secrets as expiring digests in an unexposed schema. Check live Auth UUID assignments after email/password login. A user can hold multiple roles: super_admin manages assignments and prices, secretary handles intake, population and generation, treasurer collects, content_manager publishes, medicines_admin and agriculture_admin manage their modules.

```mermaid
erDiagram
  AUTH_USERS ||--o{ ADMIN_USERS : assignments
  HOUSEHOLDS ||--o{ RESIDENTS : contains
  DOCUMENT_TYPES ||--o{ DOCUMENT_REQUESTS : quotes
  DOCUMENT_REQUESTS ||--o{ CASH_PAYMENTS : receipts
  DOCUMENT_REQUESTS ||--o{ REQUEST_EVENTS : transitions
  DOCUMENT_REQUESTS ||--o| GENERATED_CERTIFICATES : issues
```

Preserve quoted amount and type label on the request. Pending → Processing → Ready for Pickup → Released. Reject before payment. Lock the request before cash, issuance or status changes. One active numbered receipt per positive fee, retained void history, server time and Manila-local report dates. Free documents skip collection.

## Risks / Trade-offs
Confirm retention and historical reconciliation before cutover. Keep V1 backups until counts, receipts, files and Auth assignments are reconciled. Freeze writes for final copy. Reconcile new writes before reverting clients. Never reuse V1 setup scripts.
