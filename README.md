# SleepSync — Sleep Habit Tracker

SleepSync is a full-stack, self-contained sleep wellness and habit-tracking web application built for students and adults. It lets authenticated users log nightly sleep (accurately handling sleep schedules that cross midnight), track personal sleep targets and bedtime reminders, browse a searchable sleep timeline, analyze 7-day and 14-day sleep consistency trends, and view transparent, locally generated rule-based insights.

---

## 1. Project Overview and Objective

### Objective
Build a clean, practical, and privacy-respecting sleep-tracking platform that:
1. Accurately calculates overnight sleep duration across midnight (for example, `23:00` to `07:00` = `480` minutes / `8h 00m`).
2. Persists user accounts, sessions, sleep logs, and preferences in a local SQLite database through a modular REST API.
3. Isolates each user's records by authenticated `user_id` so users can only view and manage their own data.
4. Generates weekly analytics and deterministic pattern insights directly from saved database records without relying on external AI APIs or paid third-party services.

---

## 2. Technologies Used

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React icons, Motion (`motion/react`), custom SVG charts |
| **Backend** | Node.js (v22+), Express.js, TypeScript (`tsx` in dev, native Node type stripping in start), Node `crypto` (`scrypt` + `sha256`), `dotenv` |
| **Database** | SQLite via `better-sqlite3` (WAL mode, parameterized prepared statements) |

---

## 3. Local Setup and Run Instructions

### Prerequisites
- **Node.js** `v22+` (supports running `server.ts` natively via `node server.ts`)
- **npm** (included with Node.js)

### Step-by-Step Setup
1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Optional environment configuration:**
   Copy `.env.example` to `.env` if you wish to customize port, database file path, or fallback legacy user ID:
   ```bash
   cp .env.example .env
   ```
3. **Run in development mode (Express API + Vite frontend on port 3000):**
   ```bash
   npm run dev
   ```
   Open **`http://localhost:3000`** in your browser.
4. **Build and run in production mode:**
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```
   (`npm start` executes `node server.ts` and serves the compiled `dist/` bundle alongside the `/api/*` backend.)
5. **Typecheck / lint:**
   ```bash
   npm run lint
   ```

---

## 4. Environment Variables

Defined in `.env.example` and loaded by `server/config/env.ts`:

| Variable | Default Value | Accepted Format & Behavior |
|---|---|---|
| `DB_PATH` | `./data/sleepsync.db` | Relative file path inside the project workspace (e.g., `./data/sleepsync.db` or `./data/sleep.db`) or `:memory:`. Paths escaping the workspace (`../`) are rejected for security. Parent directories (such as `./data`) are created automatically at startup. |
| `DEFAULT_USER_ID` | `local_user_1` | `1–64` characters (`^[A-Za-z0-9_-]{1,64}$`). Used as the legacy identifier for pre-authentication records so any existing unowned rows can be safely migrated to the first registered user account during signup. |
| `PORT` | `3000` | Server port (defaults to `3000` for local development and preview). |
| `APP_URL` | `http://localhost:3000` | Optional base URL reference. |

> **No API keys required:** SleepSync does not use `GEMINI_API_KEY` or any external service credentials.

---

## 5. Database Setup and Sample/Seed Data Instructions

### Automatic Database Initialization
No manual SQL scripts are needed. When the server starts (`server/db/database.ts`), `initializeDatabase()` automatically:
1. Creates the parent directory (`./data`) if missing.
2. Opens the SQLite file in WAL mode (`journal_mode = WAL`) with foreign keys enabled (`foreign_keys = ON`).
3. Creates the four required tables if they do not exist:
   - `users(id, name, email, password_hash, created_at)`
   - `sessions(id, token_hash, user_id, created_at, expires_at)`
   - `sleep_logs(id, user_id, bed_at, wake_at, quality, note)`
   - `preferences(user_id, target_minutes, reminder_time, reminder_enabled, profile_role)`

### Sample / Seed Data Behavior
- **No fabricated data on startup:** Fresh accounts start with `0` sleep records so charts and averages reflect real entries only.
- **On-demand 10-day demo dataset:** Inside the UI (**Dashboard**, **Sleep History**, or **Preferences -> SQLite Database Manager**), click **Load Sample Data** (or **Load 10-Day Sample Dataset**). This calls `POST /api/sleep-logs/sample`, which inserts 10 realistic nights strictly under the currently signed-in user's `user_id` (`id` prefixed with `sample_sleep_<userId>_`).
- **Clearing sample or personal data:** Click **Clear Sample Data** or **Clear All Sleep Records** (`DELETE /api/sleep-logs`) at any time to remove all logs for your account.

---

## 6. Exact `sleep_logs` Schema and CRUD Lifecycle

### Exact SQLite Table Definition
```sql
CREATE TABLE IF NOT EXISTS sleep_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  bed_at TEXT NOT NULL,
  wake_at TEXT NOT NULL,
  quality INTEGER NOT NULL CHECK (quality BETWEEN 1 AND 5),
  note TEXT NOT NULL DEFAULT ''
);
```

| Column | Type | Purpose |
|---|---|---|
| `id` | `TEXT PRIMARY KEY` | Server-generated UUID (or per-user sample ID when seeded). |
| `user_id` | `TEXT NOT NULL` | Owner's authenticated user ID (`users.id`). |
| `bed_at` | `TEXT NOT NULL` | ISO-8601 bedtime timestamp (e.g., `2026-12-07T23:00:00`). |
| `wake_at` | `TEXT NOT NULL` | ISO-8601 wake-up timestamp (e.g., `2026-12-08T07:00:00`). |
| `quality` | `INTEGER NOT NULL` | Self-reported sleep quality rating (`1` to `5`). |
| `note` | `TEXT NOT NULL` | Optional user note (0–280 characters). |

`duration_minutes` is computed dynamically in `server/services/sleepCalculationService.ts` from `bed_at` and `wake_at` rather than stored as a redundant column.

### How Records Are Stored, Retrieved, Updated, and Deleted
All routes are defined in `server/routes/sleepLogRoutes.ts`, validated in `server/validation/sleepValidation.ts`, handled in `server/controllers/sleepLogController.ts`, and executed via parameterized `better-sqlite3` statements in `server/services/sleepLogService.ts` (full endpoint examples are in **[API.md](./API.md)**):

- **Create (`POST /api/sleep-logs`)**: Validates `bed_at`, `wake_at` (must be later than `bed_at`, 15 min to 18 hr duration, not in the future), `quality` (`1`–`5`), and `note` (`<= 280` chars). Assigns a UUID and the authenticated `req.authUser.id`, executes `INSERT INTO sleep_logs (...) VALUES (?, ?, ?, ?, ?, ?)`, and returns HTTP `201` with computed `duration_minutes`.
- **Retrieve (`GET /api/sleep-logs` & `GET /api/sleep-logs/:id`)**: Queries `SELECT ... FROM sleep_logs WHERE user_id = ? ORDER BY wake_at DESC` (or `WHERE id = ? AND user_id = ?`) and returns `200 OK` (or `404 Not Found`).
- **Update (`PUT /api/sleep-logs/:id`)**: Verifies ownership (`WHERE id = ? AND user_id = ?`), re-validates the merged sleep window, runs `UPDATE sleep_logs SET bed_at = ?, wake_at = ?, quality = ?, note = ? WHERE id = ? AND user_id = ?`, and returns the updated record with recalculated `duration_minutes`.
- **Delete (`DELETE /api/sleep-logs/:id` & `DELETE /api/sleep-logs`)**: Executes `DELETE FROM sleep_logs WHERE id = ? AND user_id = ?` (or all rows for `user_id`), returning `404` if no matching owned record exists.

---

## 7. Database Access Permissions and `user_id` Handling

- **Authentication & Password Storage**: Passwords are never stored in `localStorage` or plaintext. On signup (`POST /api/auth/signup`), passwords are hashed on the backend using Node's `crypto.scryptSync` with a random 16-byte per-user salt and verified with `crypto.timingSafeEqual`.
- **Session Persistence**: Login and signup issue a random 32-byte session token whose `SHA-256` hash is stored in the SQLite `sessions` table with a 7-day expiry. The token is delivered to the browser via an `HttpOnly` cookie (`sleepsync_session`, with `SameSite=None; Secure; Partitioned` over HTTPS and `SameSite=Lax` on local HTTP).
- **CSRF Protection**: Cookie-authenticated mutations (`POST`, `PUT`, `PATCH`, `DELETE`) verify same-origin headers / `X-Requested-With`.
- **Strict Ownership Enforcement**:
  - `requireAuth` (`server/middleware/authMiddleware.ts`) protects every `/api/sleep-logs*` and `/api/preferences*` route, returning `401 Unauthorized` when unauthenticated.
  - Controllers always take `user_id` from `req.authUser.id` on the server—never trusting a `user_id` supplied in the request body or query string.
  - Every `SELECT`, `UPDATE`, and `DELETE` includes `AND user_id = ?`, returning `404 Not Found` if a user attempts to access another user's record ID.
- **First-User Legacy Migration**: If pre-authentication records exist under `DEFAULT_USER_ID` (`local_user_1`) when `users` is empty, signing up the very first account atomically migrates those records and preferences to that user's UUID. All subsequent accounts start isolated and empty.

---

## 8. Test Cases and Actual Results

Executed directly against the running Express + SQLite backend (`NODE_ENV=production node server.ts`) using an isolated test SQLite database:

| Test ID | Test Case Description | Expected Outcome | Actual Observed Result | Status |
|---|---|---|---|---|
| **TC-01** | User signup (`POST /api/auth/signup`) and duplicate email check | `201 Created` with user object, initials `"AJ"`, and `HttpOnly` session cookie; duplicate email returns `409 Conflict` | Returned `HTTP 201` (`initials: "AJ"`, `migratedRecordsCount: 0`); second signup with same email returned `HTTP 409` (`"An account with this email already exists."`) | **PASS** |
| **TC-02** | Create overnight sleep log crossing midnight (`2026-12-07T23:00:00` to `2026-12-08T07:00:00`, quality `4`) | `201 Created` with `duration_minutes: 480` (8 hours) associated with authenticated `user_id` | Returned `HTTP 201` with `duration_minutes: 480` and `user_id` matching signed-in user | **PASS** |
| **TC-03** | Input validation for invalid sleep log (`bed_at == wake_at`, `quality: 9`) | `400 Bad Request` with structured field validation error; no row saved | Returned `HTTP 400` (`"Sleep log validation failed."`, `quality` range error) | **PASS** |
| **TC-04** | Update (`PUT`), Analytics (`GET /analytics`), and Delete (`DELETE`) lifecycle | Updating to `22:30`–`07:30` returns `duration_minutes: 540`; analytics reflect `avgMin: 540`; `DELETE` removes row so next `GET` returns `404` | `PUT` returned `HTTP 200` (`duration_minutes: 540`); `/analytics` reported `daysLogged: 1, avgMin: 540, daysMeetingGoal: 1`; `DELETE` returned `HTTP 200`; follow-up `GET` returned `HTTP 404` | **PASS** |
| **TC-05** | Access control & per-user isolation | Unauthenticated `GET /api/sleep-logs` returns `401`; User 2 attempting `GET` or `DELETE` on User 1's record returns `404` | Unauthenticated request returned `HTTP 401`; User 2 `GET` and `DELETE` on User 1's ID both returned `HTTP 404` | **PASS** |
| **TC-06** | Preferences persistence and session survival across server restart | Saving `target_minutes: 540, reminder_time: "22:00"` persists in SQLite; after killing and restarting `node server.ts`, `/api/auth/me` and `/api/preferences` still return `200` | `PUT /api/preferences` returned `HTTP 200`; after server restart, `GET /api/auth/me` returned `HTTP 200` (`Ayushi Jaiswal`) and `GET /api/preferences` returned `HTTP 200` (`target_minutes: 540, reminder_time: "22:00"`) | **PASS** |

---

## 9. Assistive Insights Disclosure (Deterministic, Rule-Based, Not AI)

All insights displayed in the **Rule-Based Local Insights** card (served from `GET /api/sleep-logs/insights` and defined in `server/services/sleepCalculationService.ts`) are **100% deterministic, rule-based, and locally generated** using explicit `if/else` threshold comparisons against your saved SQLite records and target duration (for example, comparing 7-day average duration to `target_minutes`, flagging two consecutive nights under `360` minutes, and checking bedtime standard deviation).

- **Not AI-generated:** No large language model, Gemini API, or external inference endpoint is called.
- **Not medical advice:** API responses include `meta.generated_by: "deterministic-rules"`, `meta.is_ai: false`, and `meta.is_medical_advice: false`.

---

## 10. Deployment Instructions & Cloud Run SQLite Limitations

### Building for Deployment
```bash
npm install
npm run build
NODE_ENV=production npm start
```
The Express server binds to `0.0.0.0:${PORT}` (default `3000`), serves API routes under `/api/*`, and serves the static frontend build from `dist/`.

### Important: SQLite Persistence Limitations on Google Cloud Run
While `./data/sleepsync.db` persists reliably across restarts on a local machine, VM, or Docker host with a persistent volume, **local SQLite files do NOT persist permanently on Google Cloud Run**:
1. **Ephemeral container filesystem:** Cloud Run container storage is temporary per-instance storage. Whenever Cloud Run scales to zero, restarts an instance, or deploys a new revision, the container filesystem is reset and `./data/sleepsync.db` is erased.
2. **Multi-instance isolation:** If Cloud Run scales out to multiple concurrent instances, each container writes to its own separate `./data/sleepsync.db` file, causing inconsistent user data and sessions across requests.
3. **Production recommendation:** For permanent multi-instance persistence on Google Cloud Run, replace the local SQLite database adapter with a managed external persistent database such as **Cloud SQL (PostgreSQL)** or **Cloud Firestore** (note that mounting Cloud Storage FUSE for SQLite in WAL mode is not recommended due to POSIX locking requirements).

---

## 11. Demonstration Procedure (23:00 to 07:00 Midnight-Crossing = 8 Hours)

Follow these steps during a live demonstration:
1. Start the app (`npm run dev`) and open `http://localhost:3000`.
2. On the **Sign Up** screen, enter your name (e.g., `Ayushi Jaiswal`), email, and password (minimum 8 characters), then click **Create Account**.
3. Confirm the **Dashboard** greets you personally (e.g., `"Good morning, Ayushi!"`) and shows your initials avatar (`AJ`).
4. Click **Log Sleep** in the top bar or sidebar.
5. Set **Wake-up Date** to today, **Bedtime** to `23:00` (`11:00 PM`), **Wake-up Time** to `07:00` (`7:00 AM`), select a **Sleep Quality** rating (e.g., `4 · Very Good`), and optionally add a note.
6. Observe the **Live Duration Preview** card on the right immediately display **`8h 00m`** (`11:00 PM → 7:00 AM · Crosses midnight`) using the formula `(1440 − bedtime_mins) + wakeup_mins`.
7. Click **Save Sleep Record**.
8. Confirm the record appears in **Sleep History** as **`8h 00m`**, persists in SQLite (`duration_minutes: 480`), and updates the **Dashboard** circular gauge and **Weekly Analytics** chart.
