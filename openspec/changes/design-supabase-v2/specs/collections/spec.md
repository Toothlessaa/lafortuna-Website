## Purpose
Keep collections consistent under retries and across paginated reports.

## ADDED Requirements

### Requirement: Single settlement
The system SHALL accept only the quoted cash amount and permit at most one active numbered receipt per request.

#### Scenario: Concurrent collection
- **WHEN** two staff actions record cash for the same request concurrently
- **THEN** exactly one settlement is recorded and counted once

### Requirement: Complete reports
The system SHALL calculate totals over all active receipts by Manila collection date independently of page size.

#### Scenario: Historical collection
- **WHEN** 501 payments of PHP 100 are collected in the selected period, including one requested earlier, and the page contains 50 rows
- **THEN** count is 501 and both report and export total PHP 50,100

#### Scenario: End boundary
- **WHEN** a payment is collected exactly at midnight Manila time on the day after the selected range
- **THEN** it is excluded from the detail, summary and export
