<<<<<<< HEAD
# CampusPulse AI

**Intelligent Campus Issue-Management & Predictive Operations Platform**

CampusPulse AI helps students report campus infrastructure, IT, facility, and safety problems while giving department staff and campus administrators structured triage, SLA tracking, audit timelines, and real-time operational analytics backed by Supabase PostgreSQL.

---

## 1. Problem Statement

Universities and large campuses often manage student complaints through fragmented emails, spreadsheets, or disconnected helpdesks. As a result:

- Students lack visibility into whether a reported issue was triaged, assigned, or resolved.
- Operations teams manually sort vague reports without consistent severity scoring or impact data (such as how many students are affected).
- Duplicate reports for the same outage flood queues while urgent safety hazards risk sitting behind routine maintenance tickets.
- Administrators lack live visibility into department workloads, building hotspots, and overdue SLA commitments.

## 2. Chosen Vertical

**Higher Education / Smart Campus Operations & Facility Governance**

CampusPulse AI is built specifically for multi-building academic institutions (academic blocks, libraries, laboratories, hostels, and transit hubs) operating across distinct service departments (`ELEC`, `PLMB`, `ITNS`, `FACL`, `SECR`, `SANI`, `HSTL`, `TRNS`, `GENL`).

## 3. Solution Overview

CampusPulse AI provides a role-secured web platform connecting three campus personas:

1. **Students**: Submit structured complaints (title, description, campus building/room, category, severity, and number of people affected), inspect live AI-assisted triage suggestions, review possible duplicate tickets before submitting, and track progress through a 5-stage lifecycle and audit timeline.
2. **Department Staff**: Access a strictly department-scoped operations queue, post internal or public progress updates, and mark resolved tickets with official resolution notes.
3. **Campus Administrators**: Monitor campus-wide complaints with multi-criteria filters, assign or reassign departments, transition workflow statuses, inspect audit histories, and analyze live operational telemetry on the Campus Intelligence dashboard.

---

## 4. Architecture

```text
┌───────────────────────────────────────────────────────────────────────────┐
│                        React + Vite + TypeScript SPA                      │
│                                                                           │
│  Routes & Role Guard (src/App.tsx, ProtectedRoute.tsx)                    │
│  ├── /login          -> Public Auth (Sign In / Student Sign Up)           │
│  ├── /student        -> Student Workspace (student, staff, admin)         │
│  ├── /report         -> Intake + Smart Triage Engine                      │
│  ├── /complaints     -> Personal Complaint Ledger & Audit Timeline        │
│  ├── /admin          -> Admin & Dept Staff Operations Queue (staff, admin)│
│  └── /intelligence   -> Live Recharts Telemetry Dashboard (staff, admin)  │
│                                                                           │
│  Intelligence Layer (src/intelligence/)                                   │
│  ├── categoryClassifier.ts  (Keyword rules + ambiguity detection)         │
│  ├── safetyPathway.ts       (Immediate safety hazard escalation)          │
│  ├── priorityScorer.ts      (Explainable 0–100 weighted scoring)          │
│  ├── duplicateDetector.ts   (Jaccard text + category + building match)    │
│  ├── triageEngine.ts        (Structured SmartTriageResult orchestrator)   │
│  └── campusAnalytics.ts     (Live KPI, workload, trend & overdue engine)  │
│                                                                           │
│  Service & Hook Layer (src/services/, src/hooks/)                         │
│  └── Typed Supabase Anon Client + Realtime Subscriptions + AuthContext    │
└────────────────────────────────────┬──────────────────────────────────────┘
                                     │ HTTPS + WSS (Anon Key + User JWT)
                                     ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                         Supabase (PostgreSQL + Auth)                      │
│                                                                           │
│  Tables (RLS Enabled, Anon Revoked):                                      │
│  ├── public.profiles          (role: student | staff | admin)             │
│  ├── public.departments       (9 seeded campus units + SLA targets)       │
│  ├── public.complaints        (tickets, impact count, AI metadata, SLA)   │
│  └── public.complaint_updates (public & internal audit history)           │
│                                                                           │
│  Server-Side Security Guards:                                             │
│  ├── handle_new_user()                    (forces role = 'student')       │
│  ├── prevent_privileged_profile_mutation()(blocks client role changes)    │
│  ├── guard_complaint_immutable_fields()   (protects core ticket fields)  │
│  └── list_duplicate_check_candidates()    (non-PII active ticket lookup)  │
└───────────────────────────────────────────────────────────────────────────┘
```

### Folder Structure

- `src/components/` — Reusable UI primitives (`ui/`), layout shell (`layout/`), role-filtered navigation (`navigation/`), route guards (`auth/`), complaint tables/timelines (`issues/`), and Recharts visualizations (`charts/`).
- `src/pages/` — Route pages (`LoginPage`, `StudentDashboardPage`, `ReportIssuePage`, `MyComplaintsPage`, `AdminDashboardPage`, `CampusIntelligencePage`, `NotFoundPage`).
- `src/intelligence/` — Pure TypeScript triage engine, live analytics aggregator, and Vitest unit tests (`__tests__/`).
- `src/services/` — Supabase client, auth, complaints, departments, intelligence, and storage services.
- `src/hooks/` — `AuthProvider`/`useAuth`, `useIssues`, `useDepartments`, `useIntelligence`, and `useMediaQuery`.
- `src/types/` — Strongly typed Supabase database definitions, domain interfaces, and navigation types.
- `src/utils/` — Classname helpers, constants, formatters, and input validators.
- `supabase/schema.sql` — Complete PostgreSQL migration, triggers, indexes, and RLS policies.

---

## 5. Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend Framework | React 18, TypeScript 5, Vite 6 |
| Styling & UI | Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React |
| Routing | React Router v7 (`react-router-dom`) |
| Data Visualization | Recharts (`AreaChart`, `PieChart`, `BarChart`) |
| Backend & Auth | Supabase (`@supabase/supabase-js`, PostgreSQL, Auth, Realtime) |
| Testing | Vitest |

---

## 6. Intelligent Logic (`src/intelligence/`)

CampusPulse AI uses a deterministic **AI-assisted intelligent triage engine** (explicitly rule-, keyword-, and similarity-based rather than a trained machine-learning model) so every recommendation is transparent, fast, and explainable:

1. **Keyword Classification & Ambiguity Detection (`categoryClassifier.ts`)**:
   - Evaluates word-boundary keyword matches across campus categories (`electrical`, `plumbing`, `it_network`, `facilities`, `safety_security`, `sanitation`, `hostel_housing`, `transport`).
   - Flags `isAmbiguous` when zero keywords match or competing categories tie/nearly tie, triggering `reviewRequired = true`.
2. **Immediate Safety Review Pathway (`safetyPathway.ts`)**:
   - Scans for hazard terms (`fire`, `smoke`, `gas leak`, `sparking`, `live wire`, `chemical spill`, `assault`, `emergency`, etc.) or `safety_security` category.
   - Escalates immediately to `SECR` (Campus Safety & Security) with `urgencyTag: 'immediate_safety_review'` and `reviewRequired: true`.
3. **Explainable Priority Scoring (`priorityScorer.ts`)**:
   - Computes a `0–100` score across four explicit dimensions:
     - **Severity weight** (`0–35`)
     - **Urgency signals** (`0–25`)
     - **People affected** (`0–20`, scaled from `1` to `100+` affected)
     - **Academic & operational impact** (`0–20`, weighted by academic/lab/library keywords and buildings)
   - Maps scores to `low` (`<30`), `medium` (`30–51`), `high` (`52–74`), and `critical` (`75+`), returning human-readable `reasoningFactors`.
4. **Duplicate Detection with Human Confirmation (`duplicateDetector.ts`)**:
   - Tokenizes text (removing punctuation and stop words) and computes **Jaccard similarity** weighted alongside building location match (`0.20`) and category match (`0.15`).
   - Surfaces `possibleDuplicates` with `requiresHumanReview: true` and blocks submission until the reporter explicitly confirms they reviewed the suggested matches.
5. **Live Operational Analytics (`campusAnalytics.ts`)**:
   - Filters live Supabase records by date preset/custom range, category, and department, computing KPIs, daily intake vs. resolution trends, category share, department open/resolved workload, building hotspots, and overdue SLA alerts.

---

## 7. Database Schema (`supabase/schema.sql`)

All tables use `uuid` primary keys, `created_at`/`updated_at` timestamps, foreign key constraints, filter indexes, and **Row-Level Security** (with `anon` access revoked):

- `public.departments`: Campus operational units (`id`, `name`, `code`, `contact_email`, `sla_target_hours`, `is_active`).
- `public.profiles`: Linked 1:1 to `auth.users(id)` (`id`, `email`, `full_name`, `role`, `student_id`, `department_id`). Protected by `handle_new_user()` (always assigns `'student'` on signup) and `prevent_privileged_profile_mutation()`.
- `public.complaints`: Core issue records (`id`, `ticket_code`, `title`, `description`, `category`, `priority`, `status`, `reporter_id`, `assigned_department_id`, `assigned_to_id`, `location_building`, `location_detail`, `people_affected`, `resolution_notes`, `ai_confidence`, `ai_priority_score`, `ai_summary`, `sla_due_at`, `resolved_at`). Protected by role-scoped RLS policies and `guard_complaint_immutable_fields()`.
- `public.complaint_updates`: Audit history (`id`, `complaint_id`, `author_id`, `previous_status`, `new_status`, `body`, `is_internal`). Students see only `is_internal = false` entries on their own complaints; staff see updates only for their assigned department.

---

## 8. Setup Instructions

### Prerequisites

- Node.js 20+ and npm
- A Supabase project

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and set your **public** Supabase project credentials (never put a `service_role` key in frontend env vars):

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 3. Apply Database Migration & Supabase Dashboard Settings

1. Open **Supabase Dashboard → SQL Editor** and execute [supabase/schema.sql](supabase/schema.sql).
2. In **Authentication → Providers → Email**, ensure Email authentication is enabled.
3. In **Authentication → URL Configuration**, set **Site URL** to `http://localhost:5173` (or your production domain) and add `http://localhost:5173/login` to **Redirect URLs**.
4. *(Optional)* Under **Database → Replication**, enable Realtime for `public.complaints` and `public.complaint_updates`.
5. Promote your initial administrator or department staff accounts in the **SQL Editor**:

```sql
update public.profiles
set role = 'admin'
where email = 'admin@university.edu';

update public.profiles
set role = 'staff',
    department_id = (select id from public.departments where code = 'ITNS')
where email = 'it-staff@university.edu';
```

### 4. Run Locally & Test

```bash
npm run dev       # Start Vite dev server at http://localhost:5173
npm test          # Run Vitest unit tests
npm run lint      # Run TypeScript type check
npm run build     # Build production bundle into dist/
```

---

## 9. Deployment

CampusPulse AI builds to a static Single Page Application (`dist/`) and pairs with managed Supabase:

1. Run `npm run build` (`tsc -b && vite build`).
2. Deploy `dist/` to Vercel, Netlify, or Cloudflare Pages, configuring SPA rewrite rules so all routes (`/login`, `/student`, `/report`, `/complaints`, `/admin`, `/intelligence`) serve `index.html`.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the hosting provider's environment settings.
4. Update **Supabase → Authentication → URL Configuration** with your production Site URL and `/login` redirect URL.

---

## 10. Assumptions & Limitations

- **Rule- & Similarity-Based Triage**: The triage engine uses deterministic keyword rules, domain heuristics, and Jaccard token similarity rather than a trained neural NLP model. Subtle phrasing or non-English descriptions outside the keyword vocabulary are flagged as low-confidence/ambiguous (`reviewRequired = true`) for human review.
- **Live Supabase Dependency**: No mock database or static dashboard dataset is shipped. Without `.env.local` configured and `supabase/schema.sql` applied, authenticated routes redirect to `/login` and dashboards display empty/setup states.
- **Attachment Upload Bucket**: `storageService.ts` targets an `issue-attachments` Supabase Storage bucket, while attachment file inputs are not yet exposed in `ReportIssuePage.tsx`.
- **Single-Department Assignment per Staff User**: Staff accounts are scoped to one `department_id` in `public.profiles` as enforced by PostgreSQL RLS.
=======
# campuspulse-ai
>>>>>>> 202e0ed31c7c6fc0d43472ebba9c9efd936a9e84
