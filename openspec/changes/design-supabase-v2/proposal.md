# Proposal

## Why

The legacy setup mixes destructive resets, repairs and competing function definitions. Both revenue clients filter the newest 500 requests locally, so historical reports can omit payments.

## What Changes

- Build an isolated Supabase baseline with ordered migrations and synthetic fixtures.
- **BREAKING** Use scoped operations and check identification in person. Retire leader accounts, penalties, online payments and proof uploads.
- **BREAKING** Use cash collection time for reports and return totals separately from paginated detail.

## Capabilities

### New Capabilities

- `staff-access`: Email/password login, scoped assignments and accountable actions.
- `document-processing`: Guest and walk-in intake, tracking and office release.
- `collections`: Cash receipts and complete revenue reports.

### Modified Capabilities

None.

## Impact

Both clients, notification delivery, Auth, Storage and database contracts change at cutover. This design covers the first operational slice. Production migration and other modules need separate acceptance before rollout.
