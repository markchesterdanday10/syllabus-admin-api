# CICT Syllabus Admin API

Express and MongoDB server for the [admin panel](https://github.com/markchesterdanday10/syllabus-admin-ui),
which people use to submit, review and approve course syllabi. It is being built in steps:
login, accounts, users, subjects and school years work, and syllabi are next. Until it is complete,
the panel runs on its own mock API.

## Run it

You need Node.js 24.12 or later, pnpm and Docker, which has to be running. MongoDB does not have to be
installed: `pnpm db` downloads it the first time.

```bash
pnpm install
pnpm db      # starts the database in the background
pnpm seed    # fills the database with made-up data
pnpm dev
```

The database keeps running until `docker compose stop`, which keeps its data. `docker-compose.yml` holds
its settings.

The server listens on http://127.0.0.1:3000. http://127.0.0.1:3000/health shows whether it works.

| Role          | Email                 | Password      |
| ------------- | --------------------- | ------------- |
| Administrator | `admin@example.com`   | `password123` |
| Area chair    | `chair@example.com`   | `password123` |
| Faculty       | `faculty@example.com` | `password123` |

These accounts only exist after `pnpm seed`, which replaces everything in the local database. It
refuses to run on any other database.

## API documentation

http://127.0.0.1:3000/docs shows every address of the API with Swagger, and can try them: run
`POST /auth/login` there first. The page is made from `docs/openapi.yaml` and marks what is not built
yet. It does not exist in production.

## Commands

| Command             | What it does                                      |
| ------------------- | ------------------------------------------------- |
| `pnpm db`           | Starts the local MongoDB in Docker, on port 27017 |
| `pnpm seed`         | Replaces the local data with made-up records      |
| `pnpm make-admin`   | Makes an existing account an administrator        |
| `pnpm dev`          | Server that restarts when the code changes        |
| `pnpm build`        | Compiles the server to `dist/`                    |
| `pnpm start`        | Runs the compiled server                          |
| `pnpm test`         | Tests, on a temporary MongoDB of their own        |
| `pnpm lint`         | ESLint                                            |
| `pnpm type-check`   | Type check without building                       |
| `pnpm format`       | Formats the code with Prettier                    |
| `pnpm format:check` | Checks formatting without changing files          |

A commit formats and lints the changed files. A push first runs `format:check`, `lint` and `type-check`,
and stops when one fails. CI runs the tests and the build on every pull request, and both must pass
before it can be merged.

## First administrator

Signing up always creates a faculty account. To get the first administrator, sign up in the panel and
then run `pnpm make-admin name@example.com`. Administrators can give others a role in the panel.

## Settings

The [`config`](https://github.com/node-config/node-config) package reads them from `config/`. Later
ones win:

1. `default.json`: the defaults, which are committed. Never put a secret here.
2. `local.json`: your own settings and secrets, which Git ignores. Copy `local.example.json` to start.
3. Environment variables, for hosting. `custom-environment-variables.json` lists their names.

Development needs no changes. An empty setting counts as not set.

| Setting                 | Variable          | What it does                                                         |
| ----------------------- | ----------------- | -------------------------------------------------------------------- |
| `server.host`           | `HOST`            | `0.0.0.0` accepts connections from other computers                   |
| `server.port`           | `PORT`            | Port of the server                                                   |
| `server.trustedProxies` | `TRUSTED_PROXIES` | How many proxies stand in front of the server, usually 1 when hosted |
| `appUrl`                | `APP_URL`         | Address of the panel, for links in emails                            |
| `mongodb.uri`           | `MONGODB_URI`     | Database address with its login. Empty means the one of `pnpm db`    |
| `logLevel`              | `LOG_LEVEL`       | `debug`, `info`, `warn`, `error` or `silent`                         |

In production, set `NODE_ENV=production`. `mongodb.uri` and `appUrl` are then required. With
`trustedProxies` too low, everyone shares one limit for login attempts. Too high, and people can get
around the limits.

## Layout

- `src/main.ts`, `src/server.ts`: connect to the database and start the server
- `src/app.ts`: what every request goes through
- `src/api.ts`: all routes under `/api`
- `config/`: the settings
- `src/config.ts`: checks the settings
- `src/shared/`: types and utility functions that several folders use
- `src/db/`: connection, locks and indexes
- `src/http/`: what happens to every request, such as error answers and the request log
- `src/auth/`: login, signup, sessions and password reset
- `src/account/`: what people can do with their own account
- `src/users/`: stored accounts, and what administrators and area chairs can do with them
- `src/subjects/`, `src/school-years/`: lists that administrators can edit
- `src/syllabi/`: syllabi, for now only the list of one author
- `src/limits/`: limits on repeated attempts
- `src/mail/`: emails, for now only printed in the terminal
- `src/testing/`: test helpers and the made-up data
- `scripts/`: commands for development, and what writes `CHANGELOG.md` after a merge
- `src/docs/`: the documentation page
- `docs/openapi.yaml`: the API contract, copied from the panel's repository
