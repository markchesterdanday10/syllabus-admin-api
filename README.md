# CICT Syllabus Admin API

Express and MongoDB server for the [admin panel](https://github.com/markchesterdanday10/syllabus-admin-ui),
which people use to submit, review and approve course syllabi. It is being built in steps. Until it
is complete, the panel runs on its own mock API.

## Run it

You need Node.js 24.12 or later and pnpm. MongoDB does not have to be installed: `pnpm db` downloads
it the first time.

```bash
pnpm install
pnpm db      # keep this running, and use a second terminal for the rest
pnpm seed    # fills the database with made-up data
pnpm dev
```

The server listens on http://127.0.0.1:3000. http://127.0.0.1:3000/health shows whether it works.

| Role          | Email                 | Password      |
| ------------- | --------------------- | ------------- |
| Administrator | `admin@example.com`   | `password123` |
| Area chair    | `chair@example.com`   | `password123` |
| Faculty       | `faculty@example.com` | `password123` |

These accounts only exist after `pnpm seed`, which replaces everything in the local database. It
refuses to run on any other database.

## Commands

| Command             | What it does                                           |
| ------------------- | ------------------------------------------------------ |
| `pnpm db`           | Local MongoDB on port 27017, with its data in `.data/` |
| `pnpm seed`         | Replaces the local data with made-up records           |
| `pnpm dev`          | Server that restarts when the code changes             |
| `pnpm build`        | Compiles the server to `dist/`                         |
| `pnpm start`        | Runs the compiled server                               |
| `pnpm test`         | Tests, on a temporary MongoDB of their own             |
| `pnpm lint`         | ESLint                                                 |
| `pnpm type-check`   | Type check without building                            |
| `pnpm format`       | Formats the code with Prettier                         |
| `pnpm format:check` | Checks formatting without changing files               |

A commit formats and lints the changed files. A push runs the type check.

## Settings

Development needs none. To change one, copy `.env.example` to `.env`; that file explains each
setting. In production, `MONGODB_URI` is required.

## Layout

- `src/main.ts`: starts the server
- `src/app.ts`: what every request goes through
- `src/config.ts`: reads and checks the settings
- `src/db/`: connection, stored records and indexes
- `src/http/`: errors, request bodies and the request log
- `src/auth/`: password hashing
- `src/testing/`: test helpers and the made-up data
- `scripts/`: commands for development
- `docs/openapi.yaml`: the API contract, copied from the panel's repository
