# Mentor-Mentee Management System

## Overview

A full-stack college management application for tracking mentor-mentee relationships, interactions, allocations, and report generation.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (ESM bundle)
- **Frontend**: React + Vite + Tailwind CSS + shadcn/ui
- **Auth**: Session-based (express-session + bcryptjs)

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (backend)
│   └── mentor-mentee/      # React + Vite frontend
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Sample Credentials

- **Admin**: username `admin`, password `admin123`
- **Mentors**: username e.g. `rajesh.kumar`, password `admin123`

## Database Tables

- `users` — authentication (admin and mentor accounts)
- `mentors` — mentor profiles linked to user accounts
- `mentees` — student/mentee profiles
- `allocations` — mentor-mentee assignments per academic year (unique per mentee per year)
- `interactions` — interaction records between mentor and mentee

## API Endpoints

All at `/api/`:
- `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- `GET/POST /mentors`, `GET/PUT/DELETE /mentors/:id`
- `GET/POST /mentees`, `GET/PUT/DELETE /mentees/:id`
- `GET/POST /allocations`, `PUT/DELETE /allocations/:id`
- `GET/POST /interactions`, `PUT/DELETE /interactions/:id`
- `GET /dashboard/admin`, `GET /dashboard/mentor`
- `GET /reports/consolidated`, `/reports/individual`, `/reports/yearwise`, `/reports/mentorwise`

## Frontend Pages

- `/login` — Login (both roles)
- `/admin-dashboard` — Admin stats and recent activity
- `/mentor-dashboard` — Mentor's own mentees and interactions
- `/mentors` — Manage mentors (admin only)
- `/mentees` — Manage mentees (admin only)
- `/allocations` — Mentor-mentee assignments (admin only)
- `/interactions` — Record and view interactions (both roles)
- `/reports` — All report types with filters and print/export

## Key Behaviors

- Role-based access control: admins see everything, mentors see only their data
- Mentors can only log interactions for their assigned mentees
- One mentee can only be allocated to one mentor per academic year
- All reports support filter by department, academic year, mentor, and date range
- PDF/Print and CSV export available on report pages

## Development

```bash
# Start backend
pnpm --filter @workspace/api-server run dev

# Start frontend  
pnpm --filter @workspace/mentor-mentee run dev

# Push DB schema changes
pnpm --filter @workspace/db run push

# Run API codegen after spec changes
pnpm --filter @workspace/api-spec run codegen
```
