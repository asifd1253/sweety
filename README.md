# Sweety – Blood Glucose Tracker

Sweety is a JavaScript application for tracking blood glucose readings and reviewing daily and monthly reports.

## Current status

Step 01 sets up the npm workspaces, a temporary React homepage and an Express health endpoint. Database integration, authentication, readings and reports are still planned. No PostgreSQL instance or credentials are required for this step.

## Technology stack

- Client uses React, Vite and Tailwind CSS. React Router and Axios are installed for later steps.
- Server uses Node.js, Express, dotenv and CORS. The planned PostgreSQL, validation and authentication work will use pg, Zod, bcrypt and jsonwebtoken.
- Development uses concurrently and Oxlint. Vitest and Supertest are installed for future tests.

## Prerequisites

Use Node.js 22.13.1 with npm 10.9.2 or a compatible Node.js 22 release from 22.12 onward. Git is needed to clone the repository.

## Installation

From the repository root, install both workspaces and start development.

```sh
npm ci
npm run dev
```

The defaults work without environment files. To override them, copy the relevant workspace's `.env.example` to `.env` in the same directory and edit it locally. Keep secrets out of client files and version control.

Open [the homepage](http://localhost:5173) or [the API health check](http://localhost:5000/api/health). A healthy API returns HTTP 200 with the following JSON.

```json
{"success":true,"message":"Sweety API is running"}
```

## Development commands

Run these commands from the repository root. Press Ctrl+C to stop development servers.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start both workspaces |
| `npm run dev:client` | Start Vite on port 5173 |
| `npm run dev:server` | Start Express with Node watch mode on port 5000 by default |
| `npm run build` | Build the frontend into `client/dist` |
| `npm run lint` | Check the client with Oxlint |
| `npm run preview --workspace client` | Preview a built frontend |
| `npm start --workspace server` | Run Express without watch mode |
