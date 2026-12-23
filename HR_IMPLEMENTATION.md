# DiracAI HR access and Activity Info

## Existing architecture

Django uses PostgreSQL and Django REST Framework. The root URL configuration combines the DiracAI application routes in `account` with legacy account APIs in `accountAPIs`. The configured authentication model is `account.Account`. It owns credentials, Django permission fields, and the legacy `UserType` relation. Django's built-in user class is replaced by this configured model. The employee entity in this checkout is `EmployeeProfile`, which stores employee data and links to `Account` through a required one-to-one field. `UserType` is a classification table.

The existing admin sign-in exchanges credentials at `POST /api/token/`. Employee web sign-in uses `POST /api/employee/login/` and supports employee ID, username, email, and phone as existing login identifiers. Next.js stores admin and employee JWTs in separate browser scopes. The two flows use the existing token refresh endpoint. Some Django endpoints also support Django sessions and several JWT endpoints accept an existing cookie. DiracPulse uses the existing OTP verify endpoints and server-side `DiracPulseSession` records for refresh rotation, access validation, and logout. Attendance remains associated with the same employee profile.

Next.js App Router serves the admin dashboard at `/admin1/dashboard`. Some Company Management operations live in dashboard tabs and others have separate pages. The sidebar includes Employees, Project Management, Bench, Employee Certificates, Leave, Attendance, Overtime, Documents, and Tickets. Employee Management has a paginated API, a list, and individual profile screens. Project APIs share some routes with employees' assigned-project features and separately check staff status, ownership, or membership.

The web application already uses Tailwind, reusable button, badge, tab and dialog components, the shared sidebar, and the existing authentication context. Attendance corrections and ticket assignments already have domain-specific history. Activity Info adds a central audit feed across authentication and business modules.

## Implementation

The role is a read-only employee field in the API representation. PostgreSQL enforces a partial unique constraint where `assigned_hr` is true and a check constraint requiring that the employee status be active. A separate administrator-only operation validates the linked account and locks the employee row. Concurrent requests for different employees are resolved by the unique index. The operation returns HTTP 409 to the losing request and records the successful change in the same transaction. Supported profile and account deactivation paths release the role. Removing the employee also releases the slot. Existing profiles start with the field off.

HR sign-in uses the existing employee credentials and token scope. The login response directs HR to `/hr/dashboard`, existing administrators to `/admin1/dashboard`, and other employees to the existing employee dashboard. Protected business APIs read the current database assignment. The frontend verifies access on entry, when the window regains focus, after authentication changes, and every 15 seconds while a shared dashboard is open. Revocation takes effect on the next privileged backend request with the same token.

The HR dashboard reuses the allowed Company Management tabs and mounts the shared Bench, Attendance and employee profile pages under the HR URL namespace. This keeps their requests in the employee token scope when both admin and employee tokens exist in the browser. The shared route guard prevents HR from opening the administrator dashboards and Project Management routes. The employee profile renders an administrator-only switch with confirmation, status, pending and error states. The roster uses the server's assignment field for the HR badge.

### Permission matrix

| Capability | Administrator | Assigned HR | Employee |
| --- | --- | --- | --- |
| Employee password sign-in and DiracPulse sign-in | Existing account eligibility | Existing employee credentials | Existing employee credentials |
| Admin Dashboard and Activity Info | Allowed | Restricted | Restricted |
| HR Dashboard | Admin uses existing dashboard | Allowed | Restricted |
| Employees, Bench, certificates, leave, attendance, overtime, documents | Allowed | Company Management operations with protected fields and self-approval restricted | Existing self-service and public directory data |
| Ticket Management | Allowed | Restricted | Existing ticket permissions |
| Project Management | Existing permissions | Restricted | Existing project-specific permissions |
| Employee access to assigned projects | Existing permissions | Existing employee-scoped access | Existing employee-scoped access |
| Assign or revoke HR | Allowed | Restricted | Restricted |
| Administrator account, privilege, and other employee credential administration | Existing permissions | Restricted | Restricted |
| Change or delete audit records via the API | Restricted | Restricted | Restricted |

Employee HR updates explicitly reject role, group, project assignment, and administration fields. Existing company module checks grant HR where required without altering Django staff or superuser flags. Public website content reads remain public, with administrator checks on the corresponding content writes. HR can review other employees' leave and overtime while retaining the employee workflow for their own requests.

### API changes

| Method and route | Behavior |
| --- | --- |
| `GET /api/dashboard-role/` | Returns the live role of the authenticated account. |
| `GET /api/admin/hr-assignment/<employee-pk>/` | Returns the assigned, occupied, and eligible states. |
| `PUT /api/admin/hr-assignment/<employee-pk>/` | Accepts a JSON boolean `assigned`. Repeated requests for the same state are idempotent. |
| `GET /api/admin/activity/` | Returns 25 records per page, newest first. Accepts `search`, `role`, `module`, `activity_type`, `activity_status`, `from`, `to`, and `page`. Dates use `YYYY-MM-DD`. |
| `GET /api/admin/activity/<activity-pk>/` | Returns a read-only activity record. |
| `POST /api/employee/login/` | Adds the current role to the successful response. |
| `GET /api/employees/` and employee detail | Adds the read-only assignment field to management responses. |

Existing Company Management endpoints retain their URLs. Their authorization checks distinguish employee self-service, HR operations, and administrator operations. Public project responses remain available, while internal plan data requires project-management authorization.

### Audit data and lifecycle

`EmployeeActivity` stores the actor and employee references where available, employee ID and name snapshots, role snapshot, module, activity type, description, target identifier, timestamp, outcome, direct peer IP, browser information, and a hashed correlation value where available. Its indexes support chronological queries and common filters. Account or employee deletion clears the foreign key reference and keeps the snapshots. The audit API permits reads only.

The backend records credential and OTP verification outcomes, explicit JWT logout, attendance punches, leave and overtime actions, profile changes, document and ticket mutations, and project operations through the selected application endpoints. Attendance events are recorded on new punches, so existing idempotent attendance retries do not duplicate them. HR assignment, explicit revocation, and HR release during Employee Management updates or deletion also produce records. Credential values, token strings, submitted form bodies, document contents, and secret cookies are omitted. Change records capture selected non-sensitive values such as HR assignment and leave status.

The expiration command reads the authoritative DiracPulse session expiry and records an observed expiry once. Explicit logout has a separate event. Stateless web token expiration and browser closure do not indicate a confirmed session expiration. Legacy endpoints outside the tracked routes, direct database edits, and historical activity from before this migration are outside the audit feed. Schedule the expiration command if ongoing collection of native session expirations is needed.

## Migration and rollout

From `backend` using the project's Python environment:

```bash
python manage.py migrate --plan
python manage.py migrate
python manage.py check
python manage.py log_expired_employee_sessions
```

From `frontend`:

```bash
npm run build
```

Deploy the additive migrations before serving the updated app. In this checkout, `0110_hr_and_employee_activity` follows the pre-existing local `0109_auto_20261218_0753` migration. Include that file in the release when it is absent from the target source tree. Migration `0110` adds the assignment field and constraints, audit table, foreign keys and indexes. Migration `0111_audit_session_expiration` adds the session audit marker and a partial index for pending expiration events. Both migrations were applied to the local database. There was no production deployment.

## Files

**Modified backend**

- `backend/account/` includes `api.py`, `attendance_views.py`, `auth_views.py`, `diracpulse_sessions.py`, `employee_admin_views.py`, `employee_models.py`, `employee_otp_views.py`, `employee_serializers.py`, `employee_views.py`, `private_project_views.py`, `serializers.py`, `urls.py`, and `views.py`.
- `backend/accountAPIs/views.py` and `backend/myproject/settings.py`.

**Modified frontend**

- `frontend/app/admin1/layout.tsx`, `frontend/app/admin1/dashboard/page.tsx`, `frontend/app/admin1/dashboard/EmployeeModals.tsx`, `frontend/app/admin1/dashboard/components/EmployeeCertificates.tsx`, `frontend/app/admin1/dashboard/employees/[id]/page.tsx`, and `frontend/app/login/page.tsx`.
- `frontend/app/admin1/dashboard/tickets/[id]/page.tsx`, `frontend/app/admin1/dashboard/tickets/new/page.tsx`, `frontend/components/admin/AdminSidebar.tsx`, `frontend/components/admin/EmployeeTicketManagement.tsx`, `frontend/hooks/useAuth.js`, and `frontend/lib/auth-tokens.ts`.
- `frontend/next.config.mjs` contains the earlier local API proxy change that sends requests to Django on port 8000.

**New files**

- `backend/account/activity.py`, `backend/account/activity_middleware.py`, `backend/account/hr_access.py`, `backend/account/hr_views.py`, and `backend/account/tests_hr_and_activity.py`.
- `backend/account/migrations/0110_hr_and_employee_activity.py`, `backend/account/migrations/0111_audit_session_expiration.py`, and `backend/account/management/commands/log_expired_employee_sessions.py`.
- `frontend/app/hr/layout.tsx`, `frontend/app/hr/bench/page.tsx`, `frontend/app/hr/dashboard/page.tsx`, `frontend/app/hr/dashboard/attendance/page.tsx`, `frontend/app/hr/dashboard/employees/[id]/page.tsx`.
- `frontend/app/admin1/dashboard/activity/page.tsx` and `frontend/app/admin2/layout.tsx`.
- `frontend/components/admin/CompanyAccessGate.tsx`, `frontend/components/admin/HRAssignment.tsx`, `frontend/context/CompanyAccess.tsx`, and this delivery document.

## Verification

The PostgreSQL suite covers concurrent assignments, assignment eligibility, release on account and employee deactivation or removal, roster badge data, access with an existing token after revocation, leave approval and self-approval, audit filters and pagination, the absence of credentials in audit records, read-only audit permissions, and idempotent expiration logging. The full account app suite also exercises the existing admin login, OTP, mobile attendance, employee payloads, leave, tickets, documents, and project workflows.

| Check | Result |
| --- | --- |
| HR and audit PostgreSQL tests | 6 passed. |
| Full Django account suite | 174 of 175 passed. The leave-balance fixture expects 24 days and gets 16. The same test fails on the baseline checkout. |
| Django system and migration checks | Passed. |
| TypeScript and Next.js lint | Passed. Lint reported existing warnings. |
| Frontend unit suite | The media suite passed. An existing blog test rejects the unchanged `DiracAI Team` placeholder. |
| New routes and API smoke check | The HR dashboard, Bench, Attendance, employee profile, and Activity Info returned HTTP 200 on the local frontend. Unauthenticated requests to the role and audit endpoints returned HTTP 403. |
| Interactive browser verification | Switch and badge presentation, login redirect, and sidebar navigation were verified at the code and API level. Browser interaction was not exercised. |

The ticket restriction follow-up passed 23 PostgreSQL tests covering authenticated admin, HR, and employee access and the existing ticket suite. HR routes for ticket listing, creation, and detail return HTTP 404.
