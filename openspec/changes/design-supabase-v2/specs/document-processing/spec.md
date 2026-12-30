## Purpose
Allow residents to submit and track applications while protecting personal records.

## ADDED Requirements

### Requirement: Guest privacy
The system SHALL derive the fee and initial status on submission and restrict guest tracking to a reference and valid secret.

#### Scenario: Successful submission
- **WHEN** a guest submits a complete application for an active priced type
- **THEN** the system records a pending request with the effective fee version and returns a reference and secret

#### Scenario: Tracking without proof
- **WHEN** the secret is absent, expired or invalid
- **THEN** the response reveals neither applicant data nor whether the reference exists

### Requirement: Office verification
The system SHALL accept walk-ins from secretaries and require verification at the office instead of online payment or ID uploads.

#### Scenario: Walk-in
- **WHEN** a secretary submits a walk-in request
- **THEN** the request uses the same price and release rules as online intake

### Requirement: Controlled release
The system SHALL enforce valid transitions and record each successful transition atomically.

#### Scenario: Missing receipt
- **WHEN** a fee-bearing request has no recorded cash receipt
- **THEN** release is denied and its status history remains unchanged
