# Purok Compliance & Clearance System — Implementation Plan

## Role Structure

| Role | What they do | Scope | Sidebar Links |
|------|-------------|-------|---------------|
| purok_leader | Mark attendance for meetings/pahina | Their assigned purok only | Purok Attendance |
| treasurer | Verify penalty payments, issue clearances | All puroks | Penalty Payments, Purok Clearances |
| super_admin | Full access | Everything | Everything (but hands-off) |
| agriculture_admin | Agriculture portal | Agriculture | Existing agri links |

## DB Changes

### New Tables (4)

**purok_members** — id, full_name, purok, contact_number, is_active, created_at, updated_at

**purok_activities** — id, title, activity_type (meeting/pahina), purok, activity_date, penalty_amount, created_at

**purok_attendance** — id, member_id (FK), activity_id (FK), attended, penalty_paid, proof_of_payment_url, payment_verified_at, paid_at, created_at, unique(member_id, activity_id)

**purok_clearances** — id, member_id (FK), clearance_number, issued_date, valid_until, status (active/expired/revoked), issued_by, created_at

### Modified Table — admin_users
Add column: purok text (for purok_leader role scope)

### Role Constraint
check (role in ('super_admin', 'medicines_admin', 'agriculture_admin', 'purok_leader', 'treasurer'))

## Types to Add (in src/types/index.ts)
PurokMember, PurokActivity, PurokAttendance, PurokClearance

## Admin Pages (5 files in src/pages/)

1. **PurokMembers.tsx** — CRUD for purok members (super_admin, treasurer)
2. **PurokActivities.tsx** — CRUD for activities, filtered by purok for leaders
3. **PurokAttendance.tsx** — Mark attendance via toggle switches per activity
4. **PurokPayments.tsx** — List unpaid penalties, verify payments (treasurer)
5. **PurokClearances.tsx** — Issue clearances when all penalties paid (treasurer)

## Public Page (1 file)

**CheckCompliance.tsx** — /check-compliance route
- Enter name + purok → see attendance record + unpaid penalties
- Pay via GCash (upload proof)
- Shows clearance status

## Document Request Integration
In DocumentRequestForm.tsx — add purok field + automated compliance check

## Files to Modify
- src/types/index.ts — add 4 types
- supabase-schema.sql — add 4 tables + admin_users.purok column + role constraint
- supabase-rls-policies.sql — RLS + realtime for 4 tables
- src/components/AdminPageShell.tsx — route guards for purok_leader, treasurer
- src/components/AdminSidebar.tsx — role-based sidebar links
- src/App.tsx — add all routes
- src/pages/AdminDashboard.tsx or DocumentRequestForm.tsx — integration
