# AI-Powered Applicant Tracking System (ATS)

A full-stack Applicant Tracking System built with Next.js 14, Express, TypeScript, Prisma, and PostgreSQL. Candidates can upload PDF resumes for automated skill extraction (with manual skill management as a fallback), browse open roles, apply with rule-based match scoring, and track application statuses and scheduled interviews, while recruiters can post and close jobs, review ranked applicants, open resumes, manage hiring stages, and schedule interviews with overlap protection.

---

## Working Features

- **Registration & Login with Roles**: JWT authentication (`CANDIDATE` and `RECRUITER` roles) with `bcrypt` password hashing and role-protected API routes and UI pages.
- **Session Persistence**: Stores the JWT in `localStorage`, restores the signed-in user via `GET /auth/me` on reload, and clears the token on sign-out or `401`.
- **Job Posting & Closing**: Recruiters can create jobs with skill tags and close or reopen postings (`PATCH /jobs/:id`); closed jobs reject new applications with `400`.
- **Resume Upload (PDF, 5 MB)**: Candidates can upload PDF resumes up to 5 MB via Multer, stored locally under `/uploads` and served statically by Express so recruiters can open them in a new tab.
- **Skill Extraction with Manual Fallback**: Extracts text with `pdf-parse` and parses skills via the Gemini API with Zod validation and alias normalization; falls back gracefully when no API key is configured.
- **Manual Candidate Skills**: Candidates can view, add (`POST /candidate/skills`), and persistently delete (`DELETE /candidate/skills/:id`) manual skills on their profile.
- **Applications & Rule-Based Match Scoring**: Prevents duplicate applications (`409`) and computes a 0–100 `matchScore` at apply time, weighting required job skills double.
- **Applicant Ranking**: Recruiters can filter by job and view applicants sorted by `matchScore` descending.
- **Status Workflow with History**: Recruiters can update application statuses (`APPLIED`, `REVIEWING`, `SHORTLISTED`, `INTERVIEWING`, `REJECTED`, `OFFERED`), recording every transition in `application_events`.
- **Interview Scheduling with Overlap Checks**: Recruiters can schedule (`POST /applications/:id/interviews`) and cancel (`PATCH /interviews/:id/cancel`) interviews; overlapping `SCHEDULED` interviews for the same recruiter are rejected with `409`. Times are stored in UTC and displayed in local time for both recruiters and candidates.

---

## Planned Work (Not Yet Built)

- Email notifications (application confirmation, status updates, and interview invites)
- Recruiter analytics dashboard (time-to-hire, funnel conversion, and pipeline metrics)
- Cloud file storage (implementing `CloudinaryStorageService` or S3 for production)
- Production deployment configuration (CI/CD, hosted database, and container builds)
- Gemini API key verification and live integration check
- Database seed script for sample recruiters, candidates, and jobs

---

## Tech Stack

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS
- **Backend**: Express.js, TypeScript, Prisma ORM, PostgreSQL
- **Validation & Parsing**: Zod, Multer, `pdf-parse`, Google Gemini API (`@google/generative-ai`)
- **Testing**: Jest, `ts-jest`, Supertest

---

## Setup Steps

### 1. Start PostgreSQL and Create Databases

Use a local PostgreSQL installation, or run the Docker container if you use Docker:

```bash
docker compose up -d
```

Create both the main database (`ats_db`) and the isolated test database (`ats_db_test`) (you can also create both databases in pgAdmin):

```sql
CREATE DATABASE ats_db;
CREATE DATABASE ats_db_test;
```

### 2. Server Setup (`/server`)

```bash
cd server
npm install
cp .env.example .env
```

Update `server/.env` with your local `DATABASE_URL` (pointing to `ats_db`), `DATABASE_URL_TEST` (pointing to `ats_db_test`), `JWT_SECRET`, and optional `GEMINI_API_KEY`.

Run Prisma migrations and start the server:

```bash
npx prisma migrate deploy
npm run dev
```

The backend runs at `http://localhost:8000` (health check: `http://localhost:8000/health`).

### 3. Client Setup (`/client`)

```bash
cd client
npm install
cp .env.example .env.local
```

Update `client/.env.local` with `NEXT_PUBLIC_API_URL=http://localhost:8000` and `NEXT_PUBLIC_USE_MOCKS=false` (or `true` for mock mode), then start the frontend:

```bash
npm run dev
```

The frontend runs at `http://localhost:3000`.

---

## Running Tests

Integration tests run in `/server` using Jest and Supertest against `DATABASE_URL_TEST` (`ats_db_test` only — never `ats_db`):

```bash
cd server
npm test
```

Watch mode is also available:

```bash
npm run test:watch
```

### Test Results

- **25 integration tests across 7 suites passing** (`auth`, `roles`, `jobs`, `applications`, `status`, `candidate-skills`, and `interviews`).

---

## Screenshots

- **Public Jobs Board**: *Placeholder — add screenshot at `docs/jobs-board.png`*
- **Candidate Dashboard**: *Placeholder — add screenshot at `docs/candidate-dashboard.png`*
- **Recruiter Talent Hub**: *Placeholder — add screenshot at `docs/recruiter-hub.png`*
- **Interview Scheduling**: *Placeholder — add screenshot at `docs/interview-scheduling.png`*
