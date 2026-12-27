# Sweety – Blood Glucose Tracker

Sweety is a JavaScript application for tracking blood glucose readings and reviewing daily and monthly reports.

## Current status

Step 03 connects Express to PostgreSQL through a shared pool. The React setup page, standalone SQL migrations and API health checks are available. Authentication, reading management and reports are planned.

## Technology stack

- Client uses React, Vite and Tailwind CSS. React Router and Axios are installed for later steps.
- Server uses Node.js, Express, dotenv and CORS. Zod validates configuration. Express and the standalone migration runner use pg. bcrypt and jsonwebtoken are reserved for authentication.
- Development uses concurrently and Oxlint. Vitest and Supertest are installed for future tests.

## Prerequisites

Use Node.js 22.13.1 with npm 10.9.2 or a compatible Node.js 22 release from 22.12 onward. Git is needed to clone the repository.

## Installation

From the repository root, install both workspaces with `npm ci`. Before starting the backend, complete the [PostgreSQL setup](#postgresql-setup-for-step-02e) below, including the environment file and migrations. Then start development.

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

| Variable | Step 03 behavior |
| --- | --- |
| `DATABASE_URL` | Required PostgreSQL URL with a host and database name. See the connection setup below. |
| `PORT` | Integer from 1 to 65535, default 5000 |
| `NODE_ENV` | development (default), test or production |
| `CLIENT_URL` | HTTP or HTTPS origin allowed by CORS, default `http://localhost:5173`. Omit paths, credentials, queries and fragments. |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Optional and unused in Step 03. The secret can stay blank. |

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

## Development commands

Run these commands from the repository root. Press Ctrl+C to stop development servers.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start both workspaces |
| `npm run dev:client` | Start Vite on port 5173 |
| `npm run dev:server` | Start Express with Node watch mode on port 5000 by default |
| `npm run db:migrate` | Apply pending SQL files to the local development database |
| `npm run build` | Build the frontend into `client/dist` |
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

- `public.users` requires a nonblank name and a unique, trimmed, lowercase email. The future authentication code must store a bcrypt hash in `password_hash`.
- `public.readings` requires an existing user and an integer glucose value from 40 through 600 mg/dL. Only morning fasting, after breakfast, after lunch and after dinner are allowed. A unique combination of user, date and slot limits each user to four readings per day. Deleting a user also deletes that user's readings.
- The backend will check future dates using Asia/Kolkata time and set `updated_at` on edits.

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
