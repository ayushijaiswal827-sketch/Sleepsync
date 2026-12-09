# SleepSync REST API Documentation

Base URL (local development & production): `http://localhost:3000/api`

All endpoints return JSON, validate inputs before writing to SQLite, and run completely offline without external APIs, Gemini APIs, or paid API keys.

---

## 1. Health Check

### `GET /api/health`
Verifies that the Express server and SQLite database are running.

**Response (`200 OK`)**
```json
{
  "status": "ok",
  "service": "sleepsync-api",
  "database": {
    "engine": "sqlite",
    "path": "data/sleepsync.db",
    "sizeBytes": 16384
  },
  "external_apis": false,
  "ai_services": false
}
```

---

## 2. Authentication & Session Endpoints

All `/api/sleep-logs` and `/api/preferences` endpoints require an authenticated session cookie (`sleepsync_session`, set via `HttpOnly` cookie on signup/login). Passwords are hashed on the backend using `scrypt` with per-user salts and are never stored in browser Local Storage.

### `GET /api/auth/status`
Returns whether any user accounts exist and whether pre-auth legacy records are awaiting first-account migration.

**Response (`200 OK`)**
```json
{
  "hasUsers": false,
  "legacyRecordCount": 0
}
```

### `POST /api/auth/signup`
Creates a new user account, hashes the password with `scrypt`, issues an `HttpOnly` session cookie, and safely migrates any pre-existing unowned records (`DEFAULT_USER_ID`) to the very first created account.

**Request Body**
```json
{
  "name": "Ayushi Jaiswal",
  "email": "ayushi@example.com",
  "password": "securepassword123"
}
```

**Response (`201 Created`)**
```json
{
  "user": {
    "id": "b29a2c4f-...",
    "name": "Ayushi Jaiswal",
    "email": "ayushi@example.com",
    "initials": "AJ",
    "created_at": "2026-12-08T22:00:00.000Z"
  },
  "migratedRecordsCount": 0
}
```

### `POST /api/auth/login`
Authenticates an existing user and issues an `HttpOnly` session cookie.

**Request Body**
```json
{
  "email": "ayushi@example.com",
  "password": "securepassword123"
}
```

**Response (`200 OK`)**
```json
{
  "user": {
    "id": "b29a2c4f-...",
    "name": "Ayushi Jaiswal",
    "email": "ayushi@example.com",
    "initials": "AJ",
    "created_at": "2026-12-08T22:00:00.000Z"
  }
}
```

### `GET /api/auth/me`
Returns the currently authenticated user profile from the active session (`401 Unauthorized` if not signed in).

### `POST /api/auth/logout`
Deletes the active session from SQLite and clears the `sleepsync_session` cookie.

---

## 3. Sleep Logs Endpoints (Authenticated)

SQLite table `sleep_logs` columns: `id`, `user_id`, `bed_at`, `wake_at`, `quality`, `note`.
`user_id` is always derived from the authenticated session on the server so users can only access and mutate their own records. Each API response includes computed `duration_minutes` calculated from `bed_at` and `wake_at`.

### `POST /api/sleep-logs`
Create a new sleep log record for the signed-in user.

**Request Body**
```json
{
  "bed_at": "2026-12-07T23:00:00",
  "wake_at": "2026-12-08T07:00:00",
  "quality": 4,
  "note": "Read 20 minutes before sleeping."
}
```

**Validation Rules**
- `bed_at`, `wake_at`: Valid ISO-8601 datetime strings (`YYYY-MM-DDTHH:MM(:SS)`).
- `wake_at` must be after `bed_at`, duration must be between `15` minutes and `1080` minutes (18 hours), and `wake_at` cannot be in the future.
- `quality`: Integer between `1` and `5`.
- `note`: Optional string, max `280` characters.
- `user_id`: Optional string (defaults to `local_user_1`).

**Response (`201 Created`)**
```json
{
  "id": "5b7c8a2c-98a4-4f3b-9c2d-9f41e82101f4",
  "user_id": "local_user_1",
  "bed_at": "2026-12-07T23:00:00",
  "wake_at": "2026-12-08T07:00:00",
  "quality": 4,
  "note": "Read 20 minutes before sleeping.",
  "duration_minutes": 480
}
```

**Error Response (`400 Bad Request`)**
```json
{
  "error": "Sleep duration must be at least 15 minutes.",
  "details": {
    "duration": "Sleep duration must be at least 15 minutes."
  }
}
```

---

### `GET /api/sleep-logs`
Retrieve all sleep logs for a user sorted newest first by `wake_at`.

**Query Parameters**
- `user_id` (optional, default: `local_user_1`)

**Response (`200 OK`)**
```json
{
  "records": [
    {
      "id": "5b7c8a2c-98a4-4f3b-9c2d-9f41e82101f4",
      "user_id": "local_user_1",
      "bed_at": "2026-12-07T23:00:00",
      "wake_at": "2026-12-08T07:00:00",
      "quality": 4,
      "note": "Read 20 minutes before sleeping.",
      "duration_minutes": 480
    }
  ],
  "count": 1,
  "storage": {
    "engine": "sqlite",
    "sizeBytes": 16384,
    "usingSampleData": false
  }
}
```

---

### `GET /api/sleep-logs/:id`
Retrieve a single sleep log by ID.

**Response (`200 OK`)**
```json
{
  "id": "5b7c8a2c-98a4-4f3b-9c2d-9f41e82101f4",
  "user_id": "local_user_1",
  "bed_at": "2026-12-07T23:00:00",
  "wake_at": "2026-12-08T07:00:00",
  "quality": 4,
  "note": "Read 20 minutes before sleeping.",
  "duration_minutes": 480
}
```

**Error Response (`404 Not Found`)**
```json
{
  "error": "Sleep log \"missing_id\" not found."
}
```

---

### `PUT /api/sleep-logs/:id`
Update one or more fields (`bed_at`, `wake_at`, `quality`, `note`) of an existing sleep log.

**Request Body**
```json
{
  "bed_at": "2026-12-07T23:30:00",
  "wake_at": "2026-12-08T07:30:00",
  "quality": 5,
  "note": "Updated wake-up time"
}
```

**Response (`200 OK`)**
Returns the updated sleep log object with recalculated `duration_minutes`.

---

### `DELETE /api/sleep-logs/:id`
Delete a single sleep log by ID.

**Response (`200 OK`)**
```json
{
  "deleted": true,
  "id": "5b7c8a2c-98a4-4f3b-9c2d-9f41e82101f4"
}
```

---

### `DELETE /api/sleep-logs`
Clear all sleep logs for the user (`user_id` query param optional).

**Response (`200 OK`)**
```json
{
  "cleared": true,
  "deletedCount": 10
}
```

---

### `POST /api/sleep-logs/sample`
Explicitly seeds a 10-day demo dataset into SQLite (used only when the user clicks **Load Sample Data**).

**Response (`201 Created`)**
```json
{
  "records": [ ... ],
  "count": 10,
  "sampleData": true
}
```

---

## 3. Analytics & Rule-Based Insights

### `GET /api/sleep-logs/analytics?days=7`
Computes weekly (`days=7`) or 14-day (`days=14`) analytics directly from SQLite `sleep_logs` records and `preferences.target_minutes`.

**Response (`200 OK`)**
```json
{
  "windowDays": 7,
  "target_minutes": 480,
  "summary": {
    "latestRecord": { ... },
    "todayRecord": { ... },
    "averageDurationMinutes": 470,
    "averageQuality": 4.2,
    "daysLogged": 7,
    "daysMeetingGoal": 4,
    "consistencyScore": 84,
    "bedtimeVarianceMinutes": 24,
    "durationVarianceMinutes": 18,
    "averageBedtimeFormatted": "11:20 PM",
    "averageWakeupFormatted": "7:05 AM",
    "chartPoints": [ ... ]
  }
}
```

---

### `GET /api/sleep-logs/insights`
Generates deterministic, rule-based sleep insights using `if/else` thresholds on saved SQLite records.

**Response (`200 OK`)**
```json
{
  "insights": [
    {
      "id": "goal-met",
      "title": "Weekly average meets your sleep goal",
      "message": "Over the past 7 days (7 logged), you averaged 8h 00m against your 8.0h target.",
      "ruleApplied": "Rule: 7-day average (8h 00m) ≥ target (8.0h)",
      "severity": "positive"
    }
  ],
  "meta": {
    "generated_by": "deterministic-rules",
    "is_ai": false,
    "is_medical_advice": false,
    "disclaimer": "Computed deterministically from saved SQLite records using transparent if/else thresholds. Not AI-generated and not medical advice."
  }
}
```

---

## 4. Preferences Endpoints

### `GET /api/preferences`
Retrieves saved preferences for `user_id` (creating default `480` min / `22:30` if none exist yet).

**Response (`200 OK`)**
```json
{
  "user_id": "local_user_1",
  "target_minutes": 480,
  "reminder_time": "22:30",
  "reminder_enabled": true,
  "profile_role": "Student"
}
```

### `PUT /api/preferences`
Creates or updates user preferences in SQLite.

**Request Body**
```json
{
  "user_id": "local_user_1",
  "target_minutes": 510,
  "reminder_time": "23:00",
  "reminder_enabled": true,
  "profile_role": "Student"
}
```

**Validation Rules**
- `target_minutes`: Integer between `240` (4 hours) and `720` (12 hours).
- `reminder_time`: Valid 24-hour `HH:MM` string.
- `reminder_enabled`: Boolean (optional, default `true`).
- `profile_role`: `"Student"` or `"Adult"` (optional, default `"Student"`).

**Response (`200 OK`)**
Returns the saved preferences JSON object.

---

## 5. Quick `curl` Test Commands

```bash
# 1. Check server health
curl http://localhost:3000/api/health

# 2. Create an overnight sleep log crossing midnight (23:00 -> 07:00 = 480 min)
curl -X POST http://localhost:3000/api/sleep-logs \
  -H "Content-Type: application/json" \
  -d '{"bed_at":"2026-12-07T23:00:00","wake_at":"2026-12-08T07:00:00","quality":4,"note":"Overnight test"}'

# 3. List all sleep logs
curl http://localhost:3000/api/sleep-logs

# 4. Update preferences
curl -X PUT http://localhost:3000/api/preferences \
  -H "Content-Type: application/json" \
  -d '{"target_minutes":480,"reminder_time":"22:30","reminder_enabled":true,"profile_role":"Student"}'
```
