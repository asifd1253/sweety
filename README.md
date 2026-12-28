# Sweety – Blood Glucose Tracker

Sweety lets people record up to four blood glucose readings a day and review their own daily and monthly summaries. The dashboard shows which slots are still open for the selected date.

## Features

- Register and sign in with an email address and password. The server hashes passwords with bcrypt and authenticates requests with a JWT.
- Move between dates to add, view, edit or delete readings. The form checks values and shows which slots are already taken.
- Review daily, month-to-date and previous-month reports. Open **View readings** for the daily breakdown.
- Use the same dashboard on a phone, tablet or desktop.

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, React Router, Axios, Lucide |
| Backend | Node.js, Express, Zod, bcrypt, jsonwebtoken |
| Database | PostgreSQL, node-postgres (`pg`) |
| Tests | Vitest, Supertest |

## Local setup

You'll need Git, Node.js with npm, and a running PostgreSQL server with either pgAdmin or `psql`. For the full toolchain, including Vitest, use Node.js 22.12+ in the 22.x series, 24.x or 26+. I tested the setup with Node.js 22.13.1, npm 10.9.2 and PostgreSQL 18.7.

### 1. Clone and install

```sh
git clone https://github.com/asifd1253/sweety.git
cd sweety
npm ci
```

Run the npm commands from the repository root. npm workspaces install the client and server together using the root lockfile.

### 2. Create the local database

The repository includes the SQL migration. You run PostgreSQL on your machine and supply your own database credentials. You don't need access to the developer's database.

In pgAdmin, connect to the `postgres` database as an administrator and open Query Tool. Alternatively, use `psql -h localhost -U postgres -d postgres`. Choose a private password and run this statement once.

```sql
CREATE ROLE sweety_user
WITH LOGIN PASSWORD 'replace_with_your_own_password';
```

Run the following statement separately, outside any explicit transaction, with auto-commit enabled.

```sql
CREATE DATABASE sweety_db OWNER sweety_user;
```

If the role and database already exist, reuse them. The role needs `USAGE` and `CREATE` on the `public` schema in `sweety_db`. The database owner normally has both on a fresh installation. If needed, reconnect as an administrator to **sweety_db** and run `GRANT USAGE, CREATE ON SCHEMA public TO sweety_user;`.

The migration and seed commands check for a local `sweety_db` connection as `sweety_user` without URL options. If you prefer an existing database with different names, apply [the schema](server/database/migrations/001_initial_schema.sql) once in an empty database using its owner, set `DATABASE_URL` accordingly and skip the guarded setup commands. Register a new account in the app in that case.

### 3. Configure the environment

Copy the examples on a fresh checkout. Keep any existing local configuration.

Git Bash, macOS or Linux

```sh
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Windows PowerShell

```powershell
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
```

In `server/.env`, replace the password placeholder with the URL-encoded password you chose for the PostgreSQL role.

```dotenv
DATABASE_URL=postgresql://sweety_user:YOUR_URL_ENCODED_PASSWORD@localhost:5432/sweety_db
```

Encode special characters in the password portion only. For example, `@` becomes `%40` and `#` becomes `%23`. Use the original password when connecting with pgAdmin or psql.

Generate a private signing key locally and paste the output after `JWT_SECRET=` in `server/.env`.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

The remaining server defaults are `PORT=5000`, `NODE_ENV=development`, `CLIENT_URL=http://localhost:5173` and `JWT_EXPIRES_IN=7d`. Shell variables take precedence over the file.

The client uses `VITE_API_URL=http://localhost:5000/api`. Vite exposes `VITE_` variables to the browser. Keep database credentials and signing keys in the server environment only. Restart the dev servers after changing configuration.

### 4. Migrate and seed

```sh
npm run db:migrate
npm run db:seed
```

The migration creates the tables and constraints and records which SQL files have run. Both commands connect directly to PostgreSQL. Neither needs a running API or a JWT secret.

The optional local demo data includes three readings today, earlier days this month where available, and 18 days from the previous month. On a fresh seed, **After dinner** is available to try. Running the seed again fills missing sample slots and preserves existing measurements and passwords. A deleted sample can reappear on the next run.

The seed records the account ID in `sweety_demo_account`. If the email belongs to an account the seed cannot verify, it stops without changing that account. Use a separate local database instance for the demo if that email is already in use.

### 5. Start the application

```sh
npm run dev
```

Open [Sweety](http://localhost:5173) in your browser. The API listens on `http://localhost:5000`. Check [API health](http://localhost:5000/api/health) and [database connectivity](http://localhost:5000/api/health/db) if the app cannot connect.

To start the two processes individually, run `npm run dev:client` and `npm run dev:server` in separate terminals.

## Demo account

`npm run db:seed` creates this public account for local evaluation with fictional readings. These are application login details. Use a separate private password for PostgreSQL.

| Email | Password |
| --- | --- |
| `demo@example.com` | `SweetyDemo@123` |

## Reports

For a selected date of **15 October 2026**, the three periods are as follows.

| Report | Inclusive dates |
| --- | --- |
| Daily | 15 October 2026 |
| Month to date | 1–15 October 2026 |
| Previous month | 1–30 September 2026 |

Each report shows the highest and lowest measurements, the number of readings and the average in mg/dl. PostgreSQL averages individual readings across the period and rounds to one decimal place. A day with four readings contributes four measurements to the monthly average.

## Tests and build

```sh
npm test
npm run lint
npm run build
```

The default Vitest suite covers registration, authentication, reading CRUD, input validation, ownership checks, report responses, date boundaries and sample generation. The API tests in this run mock database access. The lint command checks the frontend and the build writes to `client/dist`.

### Live PostgreSQL tests

Run these separately after configuring the server and applying the migration. The suite checks for `localhost:5432/sweety_db` as `sweety_user`. It exercises the real SQL, including report calculations, ordering, edits and ownership isolation. It creates temporary users inside a transaction, rolls it back and checks cleanup. PostgreSQL identity sequences can still advance.

Git Bash, macOS or Linux

```sh
RUN_REPORTS_POSTGRES=1 npm test --workspace server -- tests/reports.postgres.test.js
```

Windows PowerShell

```powershell
$env:RUN_REPORTS_POSTGRES = '1'
try {
  npm test --workspace server -- tests/reports.postgres.test.js
} finally {
  Remove-Item Env:RUN_REPORTS_POSTGRES
}
```

## Project structure

```text
client/src/          React pages, components, hooks and API calls
server/src/          Express routes, validation, authentication and queries
server/database/     Migration runner, SQL migrations and local demo seed
server/tests/        API, sample data and PostgreSQL integration tests
```

## API overview

Registration and login are public. For all other endpoints below, send the token returned by login in the `Authorization: Bearer <token>` header. The server takes the user ID from the verified token.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Sign in and receive a token |
| GET | `/api/auth/me` | Get the signed-in user's profile |
| POST | `/api/readings` | Add a reading |
| GET | `/api/readings` | List readings, optionally filtered by `?date=YYYY-MM-DD` |
| GET | `/api/readings/:id` | Get one reading |
| PUT | `/api/readings/:id` | Update the date, slot and glucose value |
| DELETE | `/api/readings/:id` | Delete a reading |
| GET | `/api/reports?date=YYYY-MM-DD` | Get all three summaries and the selected day's readings |

## Notes

### Assumptions

- Today is determined in Asia/Kolkata. Future dates are unavailable.
- Each user can record one reading per calendar day in each slot — Morning (fasting), After breakfast, After lunch and After dinner.
- Glucose values are whole numbers from 40 through 600 mg/dl, inclusive.
- The monthly report covers the complete previous calendar month.
- Empty periods show a message and omit glucose values.

### What I would improve with more time

I'd automate browser workflows such as moving a reading between dates and checking both reports. I'd also test the date picker and dialogs with people using screen readers and mobile keyboards.
