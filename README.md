# Meridian Capstone — Student Final-Year Project Supervision Management System

A full-stack university web application managing undergraduate final-year capstone projects (teams of **3–4 students**) across their complete lifecycle: team formation, proposal review and revision history, departmental advisor assignment and credit-hour workload monitoring, weekly supervision meetings, secure document versioning, plagiarism checking, advisor defense qualification, confidential examiner assignment, conflict-free defense scheduling, final rubric evaluation, reporting, and audit logging.

> **Runtime Note:** In this AI Studio environment, the application runs as a full-stack **React + TypeScript + Tailwind CSS + Express + Drizzle ORM + Cloud SQL PostgreSQL** system with **Firebase Authentication (Google SSO)** and **BCrypt + JWT** university role accounts.

---

## Core Business Rules Implemented

- **BR-01 (Team Size):** Strictly enforces 3–4 unique undergraduate students per team on both frontend and backend (`src/utils/domainRules.ts` + `POST /api/teams`).
- **BR-02 (Project Scope):** Undergraduate team-based Final-Year Projects only (no individual thesis track).
- **BR-03 (Advisor Assignment):** Restricted exclusively to the Department Head (`DEPARTMENT_HEAD` role).
- **BR-04 (Advisor Workload):** Configurable credit-hour workload combining lecture teaching hours and supervised team equivalents (`workload_credit_hours_per_team`, `workload_max_combined_credits`).
- **BR-05 (Supervision Meetings):** Restricted to Monday–Friday with configurable 30-minute weekly duration guidance.
- **BR-06 (Examiner Anonymity):** Examiner identities are redacted server-side (`sanitizeDefenseForRole`) on all `STUDENT` API responses and notifications prior to defense.
- **BR-07 (Proposal Rejection History):** Preserves all rejected proposal versions and comments while teams submit revised titles.
- **BR-08 (Defense Qualification):** Advisors mark projects `PENDING`, `QUALIFIED`, or `NOT_QUALIFIED`. Only `QUALIFIED` projects can be assigned examiners or scheduled for defense.
- **BR-09 (Plagiarism Module):** Pluggable originality check interface storing document label, check date, similarity %, computed status, report reference, provider, and student visibility flag.
- **BR-10 & Scheduling Conflict Detection:** Supports `IN_PERSON` (room required) and `ONLINE` (HTTPS meeting URL required) modes while rejecting overlapping room bookings and simultaneous examiner assignments.

---

## Default Test Accounts (Seeded Automatically)

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **Department Head** | Dr. Evelyn Brooks | `head@meridian.edu` | `MeridianHead2026!` |
| **Faculty Advisor** | Dr. Marcus Chen | `advisor.chen@meridian.edu` | `MeridianAdv2026!` |
| **Faculty Advisor** | Dr. Astrid Lindqvist | `advisor.lindqvist@meridian.edu` | `MeridianAdv2026!` |
| **Faculty Advisor** | Dr. Mateo Alvarez | `advisor.alvarez@meridian.edu` | `MeridianAdv2026!` |
| **Student (Team Orion)** | Maya Patel | `maya.patel@meridian.edu` | `MeridianStu2026!` |
| **Student (Team Pulse)** | Liam O'Connor | `liam.oconnor@meridian.edu` | `MeridianStu2026!` |
| **Student (Team Solis)** | Nadia Hassan | `nadia.hassan@meridian.edu` | `MeridianStu2026!` |
| **Student (Team Veritas)** | Daniel Kim | `daniel.kim@meridian.edu` | `MeridianStu2026!` |
| **Panel Examiner** | Dr. Amara Okafor | `examiner.okafor@meridian.edu` | `MeridianExam2026!` |
| **External Examiner** | Prof. Helena Novak | `examiner.novak@meridian.edu` | `MeridianExam2026!` |

---

## Stakeholder Clarification Registry (`TODO — Requires stakeholder clarification`)

All unconfirmed institutional policies are stored as runtime-editable rows in `system_settings` (manageable via **Admin → Settings & Policies**):

1. Exact university plagiarism similarity threshold (`plagiarism_max_threshold_percent`)
2. Remediation workflow when an advisor marks a team `NOT_QUALIFIED` (`not_qualified_remediation_policy`)
3. Exact advisor workload credit-hour formula & overload threshold (`workload_credit_hours_per_team`, `workload_max_combined_credits`)
4. Examiner assignment authority (`examiner_assignment_authority`)
5. Maximum projects per examiner per term (`examiner_max_projects_per_term`)
6. Standard defense duration and daily defense cap (`default_defense_duration_minutes`, `max_defenses_per_day`)
7. Post-defense examiner identity reveal to students (`reveal_examiner_after_defense`)
8. Exact evaluation criteria and grading weights (`evaluation_weights_json`)
9. Failed defense retake/deferral policy (`failed_defense_policy`)
10. Team member modification and post-approval title change policies (`allow_team_member_changes`, `allow_title_change_after_approval`)
11. Approved online defense video platform (`approved_online_defense_platform`)

---

## REST API Overview

- `GET /api/public/overview` — Aggregate institutional metrics (no PII)
- `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/profile`
- `GET /api/dashboard/summary`
- `GET/POST /api/students`, `GET/POST /api/teams`, `GET /api/projects`, `PUT /api/projects/:id/status`
- `GET/POST /api/proposals`, `PUT /api/proposals/:id/status`
- `GET /api/advisors/workload`, `POST /api/advisors`, `POST /api/advisor-assignments`
- `GET/POST /api/documents`, `PUT /api/documents/:id/review`, `GET /api/documents/:versionId/download`
- `GET/POST /api/feedback`, `GET/POST /api/meetings`, `GET/POST /api/progress`
- `GET/POST /api/plagiarism-checks`, `POST /api/defense-qualification`
- `GET/POST /api/examiners`, `POST /api/examiners/assign`
- `GET/POST /api/rooms`, `GET/POST /api/defenses`, `PUT /api/defenses/:id/status`
- `GET/POST /api/evaluations`
- `GET /api/notifications`, `PUT /api/notifications/:id/read`, `PUT /api/notifications/read-all`
- `GET /api/reports`, `GET /api/audit-logs`, `GET/PUT /api/settings`

---

## Security Controls

- **Authentication:** Firebase Auth ID Token verification (`firebase-admin`) and `bcryptjs` + JWT verification (`jsonwebtoken`) via `Authorization: Bearer` tokens stored strictly in React memory (never `localStorage`).
- **Authorization:** Server-side `requireAuth`, `requireRole`, and `getAccessibleProjectIds` project-membership scoping on every protected route.
- **SQL Safety:** 100% parameterized queries via Drizzle ORM against PostgreSQL.
- **Secure File Storage:** Multipart upload validation (`.pdf`, `.doc`, `.docx`, `.ppt`, `.pptx`, 10 MB cap), UUID stored filenames confined with `path.resolve` + trailing separator boundary check, and authenticated RBAC download streaming.
- **Audit Logging:** Every critical governance transition writes an immutable record to `audit_logs`.

---

## Local Setup & Commands

```bash
# Install dependencies
npm install

# Configure environment variables (copy .env.example to .env)
cp .env.example .env

# Run unit tests for business rules (BR-01 through BR-10 & conflict detection)
npm test

# Type-check and compile
npm run lint
npm run build

# Start development server (Express API + Vite on port 3000)
npm run dev

# Start production server
npm start
```
