## Purpose
Limit staff access to the records and actions required by active assignments.

## ADDED Requirements

### Requirement: Live staff authorization
The system SHALL accept email and password login and require an authenticated session and an active matching assignment for every staff operation.

#### Scenario: Treasury access
- **WHEN** a treasurer opens collections after password login
- **THEN** no applicant address, ID or contact details are returned

#### Scenario: Revoked or incomplete authorization
- **WHEN** a user has no assignment or their assignment has been revoked during an existing session
- **THEN** the next privileged operation is denied without changing business records

### Requirement: Accountable administration
The system SHALL prohibit self-grants and maintain an append-only audit of assignment changes and financial decisions.

#### Scenario: Assignment change
- **WHEN** an administrator assigns another user to a staff role
- **THEN** the grant and audit event commit together with actor, target, scope and server time
