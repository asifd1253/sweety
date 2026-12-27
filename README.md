# Sweety – Blood Glucose Tracker

Sweety is a JavaScript application for tracking blood glucose readings and reviewing daily and monthly reports.

## Current status

Step 06 adds daily, month-to-date and previous-month reports to the authenticated reading APIs. Registration, login, profile lookup, SQL migrations and health checks are available. The frontend is still a setup page.

## Technology stack

- Client uses React, Vite and Tailwind CSS. React Router and Axios are installed for later steps.
- Server uses Node.js, Express, dotenv and CORS. Zod validates configuration. Express and the standalone migration runner use pg. bcrypt hashes passwords and jsonwebtoken signs and verifies access tokens.
- Development uses concurrently and Oxlint. Vitest and Supertest exercise the authentication, reading and report APIs.

## Prerequisites

Use Node.js 22.13.1 with npm 10.9.2 or a compatible Node.js 22 release from 22.12 onward. Git is needed to clone the repository.

## Installation

From the repository root, install both workspaces with `npm ci`. Before starting the backend, complete the [PostgreSQL setup](#postgresql-setup-for-step-02e) below, including the environment file and migrations, and [configure authentication](#authentication-setup). Then start development.

```sh
npm run dev
```

Use `npm run dev:server` for the API alone. The frontend can run independently with `npm run dev:client`. Keep secrets out of client files and version control.

Open [the homepage](http://localhost:5173) or [the API health check](http://localhost:5000/api/health). A healthy API returns HTTP 200 with the following JSON.

```json
{"success":true,"message":"Sweety API is running"}
```

## Backend configuration and health checks

The API reads `server/.env` regardless of the working directory. Variables already set in your shell take precedence. Restart the backend after editing the file.

| Variable | API behavior |
| --- | --- |
| `DATABASE_URL` | Required PostgreSQL URL with a host and database name. See the connection setup below. |
| `PORT` | Integer from 1 to 65535, default 5000 |
| `NODE_ENV` | development (default), test or production |
| `CLIENT_URL` | HTTP or HTTPS origin allowed by CORS, default `http://localhost:5173`. Omit paths, credentials, queries and fragments. |
| `JWT_SECRET` | Required by the API. Generate a private random key as described below. |
| `JWT_EXPIRES_IN` | Defaults to `7d`. Use 1–6 digits starting with a nonzero digit followed by s, m, h or d, such as `30m` or `12h`. |

The API checks configuration and runs `SELECT 1` before listening. If PostgreSQL is unreachable or authentication fails, startup closes the pool and exits with a nonzero status. Check the service, database and local settings before restarting. Node watch mode may keep waiting for edits after the child exits. Startup does not apply migrations.

With the API running, use Git Bash to inspect the status and JSON. Substitute your configured port if needed.

```sh
curl -i http://localhost:5000/api/health
curl -i http://localhost:5000/api/health/db
```

| Request | Expected result |
| --- | --- |
| `GET /api/health` | 200 with “Sweety API is running”. No database query. |
| `GET /api/health/db` | 200 with “Database connection successful” when the query succeeds |
| `GET /api/health/db` during an outage after startup | 503 with “Database is temporarily unavailable” |
| Unknown route | 404 with “Route not found” |
| Malformed JSON body | 400 with “Invalid JSON” |
| Unexpected internal error | 500 with “Internal server error” |

Success responses contain `success: true`. Errors contain `success: false`. The database check tests connectivity only. Use the migration checks below to verify tables.

On SIGINT or SIGTERM the API stops accepting requests, waits for active requests and closes the pool. Shutdown has a ten-second limit.

## Authentication setup

Keep an existing strong `JWT_SECRET` unchanged. For a new installation, generate 32 random bytes as 64 hexadecimal characters. In Git Bash on Windows, this command copies the new value to the clipboard without printing it.

```sh
node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))" | clip.exe
```

Paste the value into the blank `JWT_SECRET` field in `server/.env` and clear the clipboard. Keep the key private. The API rejects short keys, common placeholders and simple repeated patterns. Changing the key invalidates existing tokens. The standalone migration command needs no JWT key.

Run `npm run dev:server` at the repository root. Send JSON with `Content-Type: application/json`. The values in angle brackets below are placeholders. Substitute a private password and the token returned by login.

### POST /api/auth/register

```json
{"name":"Asif D","email":"asif@example.com","password":"<your password>"}
```

Names are trimmed and must contain 2–100 Unicode code points. Email addresses are trimmed, lowercased, checked for valid format and limited to 255 characters. Registration requires at least eight password characters. Both endpoints reject blank passwords and passwords over 72 UTF-8 bytes. Some characters take multiple bytes. Spaces around a password are preserved. Registration uses bcrypt with cost 12.

HTTP 201 creates the account. Log in separately to obtain an access token.

```json
{"success":true,"message":"Registration successful","data":{"user":{"id":1,"name":"Asif D","email":"asif@example.com"}}}
```

### POST /api/auth/login

```json
{"email":"asif@example.com","password":"<your password>"}
```

HTTP 200 returns an HS256 access token with a string user ID in the subject and an expiration time.

```json
{"success":true,"message":"Login successful","data":{"user":{"id":1,"name":"Asif D","email":"asif@example.com"},"token":"<signed-access-token>"}}
```

### GET /api/auth/me

Send this header without a request body.

```http
Authorization: Bearer <signed-access-token>
```

HTTP 200 returns the profile associated with the verified token.

```json
{"success":true,"data":{"user":{"id":1,"name":"Asif D","email":"asif@example.com"}}}
```

Clients log out by discarding the token. A copied token remains valid until expiration. Server-side token revocation and refresh tokens are outside this assignment.

### Authentication errors and tests

- HTTP 400 indicates invalid input. Field errors use the following format.
- HTTP 401 indicates invalid login credentials, a missing or invalid token, an expired token or a missing account on profile lookup.
- HTTP 409 indicates that the normalized email is already registered.

```json
{"success":false,"message":"Please correct the highlighted fields.","errors":{"email":"Please enter a valid email address."}}
```

Run `npm test` from the root or `npm test --workspace server -- tests/auth.test.js` for the authentication file alone. Tests mock database queries and configuration and use a temporary signing key, real bcrypt and real JWT verification. They do not require PostgreSQL or local credentials.

## Blood glucose readings

Send `Authorization: Bearer <signed-access-token>` on every request. POST and PUT require `Content-Type: application/json`. Ownership comes exclusively from the verified token. Each database query is scoped to that user.

| Method | Path | Success |
| --- | --- | --- |
| POST | `/api/readings` | 201 with the created reading |
| GET | `/api/readings` | 200 with all your readings, newest date first |
| GET | `/api/readings?date=2024-02-29` | 200 with your readings for one date |
| GET | `/api/readings/:id` | 200 with one reading |
| PUT | `/api/readings/:id` | 200 with the updated reading |
| DELETE | `/api/readings/:id` | 200 with a confirmation. The slot becomes available again. |

### Rules

1. Supply a real calendar date in `YYYY-MM-DD` format. Today is determined in Asia/Kolkata. Future dates are rejected for writes and filters. Dates are returned unchanged, independently of the server timezone.
2. Choose one of the four slots below. Readings within a date follow this display order.
3. Supply a whole JSON number from 40 through 600 mg/dl inclusive. Strings and decimals are rejected.
4. Record each slot at most once per user per date.
5. Record at most four readings per user per date. A full day takes precedence over a duplicate-slot error when adding a reading.

| Slot | Label |
| --- | --- |
| `MORNING_FASTING` | Morning (fasting) |
| `AFTER_BREAKFAST` | After breakfast |
| `AFTER_LUNCH` | After lunch |
| `AFTER_DINNER` | After dinner |

### Examples

Send exactly these three fields for both creation and full updates.

```json
{"readingDate":"2024-02-29","timeSlot":"MORNING_FASTING","glucoseValue":95}
```

Example creation response

```json
{
  "success": true,
  "message": "Reading added successfully.",
  "data": {
    "reading": {
      "id": 7,
      "readingDate": "2024-02-29",
      "timeSlot": "MORNING_FASTING",
      "glucoseValue": 95,
      "createdAt": "2024-02-29T04:00:00.000Z",
      "updatedAt": "2024-02-29T04:00:00.000Z"
    }
  }
}
```

A list returns the same objects in `data.readings`. An empty list looks like this.

```json
{"success":true,"data":{"readings":[],"count":0}}
```

PUT excludes the current row from occupancy checks, so you can edit a full day or move to a free date and slot. It preserves `createdAt` and refreshes `updatedAt`. PostgreSQL enforces the four allowed slots and the unique user/date/slot combination even when submissions overlap.

- **400** indicates invalid fields, a malformed ID or an invalid date filter. Validation errors identify the affected fields in `errors`.
- **401** indicates missing or invalid authentication.
- **404** returns “Reading not found.” for both missing readings and readings owned by another user.
- **409** identifies the occupied slot or reports “You can add only 4 readings per day.”

Run `npm test` for all backend tests or `npm test --workspace server -- tests/readings.test.js` for readings only. These tests mock database access. Actual SQL ordering and concurrent uniqueness require separate PostgreSQL verification.

## Reports

Use `GET /api/reports?date=2026-10-15` with `Authorization: Bearer <signed-access-token>`. Omit `date` to use today in Asia/Kolkata. Supply just one real calendar date in `YYYY-MM-DD` format. Future dates, repeated dates, user IDs and custom ranges return HTTP 400. Missing or invalid authentication returns HTTP 401.

For **15 October 2026**, all boundaries are inclusive.

| Result | Period | Example |
| --- | --- | --- |
| `daily` | Selected date, including readings in time-slot order | 15 October |
| `monthToDate` | First day of the selected month through the selected date | 1–15 October |
| `monthly` | Entire preceding calendar month | 1–30 September |

PostgreSQL calculates the highest and lowest values, average and reading count using only the signed-in user's readings. Each reading has equal weight. Only the final average is rounded to one decimal place. JSON numbers can omit a trailing zero. Edits and deletions are reflected on the next request.

Example HTTP 200 response for a user with a single reading in October and none in September

```json
{
  "success": true,
  "data": {
    "selectedDate": "2026-10-15",
    "daily": {
      "startDate": "2026-10-15", "endDate": "2026-10-15",
      "highest": 95, "lowest": 95, "average": 95, "count": 1,
      "readings": [
        { "id": 7, "readingDate": "2026-10-15", "timeSlot": "MORNING_FASTING", "glucoseValue": 95 }
      ]
    },
    "monthToDate": {
      "startDate": "2026-10-01", "endDate": "2026-10-15",
      "highest": 95, "lowest": 95, "average": 95, "count": 1
    },
    "monthly": {
      "startDate": "2026-09-01", "endDate": "2026-09-30",
      "highest": null, "lowest": null, "average": null, "count": 0
    }
  }
}
```

Each empty period keeps its dates and returns null metrics with a count of zero. An empty day also includes `readings: []`. Empty reports return HTTP 200.

### Report tests

From the root in Git Bash, run the calendar and HTTP tests with mocked database access, then optionally run the live SQL tests against the migrated local development database.

```sh
npm test --workspace server -- tests/reports.test.js
RUN_REPORTS_POSTGRES=1 npm test --workspace server -- tests/reports.postgres.test.js
```

The live suite uses two temporary users in a transaction, rolls it back and verifies cleanup. PostgreSQL identity sequences may advance. The default `npm test` skips this suite unless explicitly enabled.

## Development commands

Run these commands from the repository root. Press Ctrl+C to stop development servers.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start both workspaces |
| `npm run dev:client` | Start Vite on port 5173 |
| `npm run dev:server` | Start Express with Node watch mode on port 5000 by default |
| `npm run db:migrate` | Apply pending SQL files to the local development database |
| `npm run build` | Build the frontend into `client/dist` |
| `npm test` | Run the server tests once |
| `npm run lint` | Check the client with Oxlint |
| `npm run preview --workspace client` | Preview a built frontend |
| `npm start --workspace server` | Run Express without watch mode |

## PostgreSQL setup for Step 02E

Use a running local PostgreSQL server with identity column support (PostgreSQL 10 or newer) and pgAdmin 4. Use a supported PostgreSQL release for new installations.

### Prepare the database in pgAdmin

Connect to the local server on port 5432 as an administrator. Skip creation steps for objects you already have.

1. Right-click **Login/Group Roles** and choose **Create → Login/Group Role**. Enter **sweety_user**, set a private password under **Definition**, enable **Can login** under **Privileges**, and save. Superuser privileges are unnecessary.
2. Right-click **Databases** and choose **Create → Database**. Enter **sweety_db**, select **sweety_user** as the owner and save.
3. Open the Query Tool for **sweety_db**. Check the database name and confirm both permission columns are true before migrating. If either is false, ask the administrator for USAGE and CREATE on the public schema.

```sql
SELECT current_database(),
       has_schema_privilege('sweety_user', 'public', 'USAGE') AS can_use,
       has_schema_privilege('sweety_user', 'public', 'CREATE') AS can_create;
```

### Configure the connection

In Git Bash at the project root, create the local file only if it is missing.

```sh
test -f server/.env || cp server/.env.example server/.env
```

Edit `server/.env` locally. Replace only the password placeholder in this example.

```dotenv
DATABASE_URL=postgresql://sweety_user:YOUR_URL_ENCODED_PASSWORD@localhost:5432/sweety_db
```

URL-encode special characters in the password once. For example, use `%40` for `@`, `%23` for `#`, `%3A` for `:`, `%2F` for `/` and `%25` for `%`. Leave the URL separators unchanged. Use the original password in pgAdmin. Keep the local file private. An exported `DATABASE_URL` takes precedence over the file.

### Apply and verify

Run these commands from the root. The runner accepts the local development target above without query parameters. It checks the connected database and role before creating tables.

```sh
npm run db:migrate
npm run db:migrate
```

On a fresh database expect `Applied 001_initial_schema.sql` followed by `Skipped 001_initial_schema.sql`. Files run in filename order. Each SQL file and its entry in `public.schema_migrations` commit together. The tracking table records the unique filename and application time. Add a new numbered file for later changes. If an untracked table already exists, inspect the conflict before retrying.

- `public.users` requires a nonblank name and a unique, trimmed, lowercase email. Registration stores a bcrypt hash in `password_hash`.
- `public.readings` requires an existing user and an integer glucose value from 40 through 600 mg/dL. Only morning fasting, after breakfast, after lunch and after dinner are allowed. A unique combination of user, date and slot limits each user to four readings per day. Deleting a user also deletes that user's readings.
- The backend checks future dates using Asia/Kolkata time and sets `updated_at` on edits.

Run these read-only checks in the pgAdmin Query Tool for **sweety_db**, one query at a time. Expect one initial migration entry, 15 columns across three tables, and the primary keys plus the eight named application constraints in the [initial SQL](server/database/migrations/001_initial_schema.sql).

```sql
SELECT filename, applied_at FROM public.schema_migrations ORDER BY filename;

SELECT table_name, column_name, data_type, character_maximum_length,
       is_nullable, identity_generation, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('users', 'readings', 'schema_migrations')
ORDER BY table_name, ordinal_position;

SELECT conrelid::regclass AS table_name, conname, pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid IN ('public.users'::regclass, 'public.readings'::regclass,
                   'public.schema_migrations'::regclass)
ORDER BY table_name, conname;
```
