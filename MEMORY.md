# Project memory: syllabus-admin-api

For AI assistants. Holds only what the code does not make obvious. Not repeated here: coding rules (`CLAUDE.md`), setup, commands and folders (`README.md`), API details (`docs/openapi.yaml`).

**Before editing:** follow "Project Memory" in `CLAUDE.md`, which says when to update this file and in what format. This repo is public: no secrets, real names, real emails or private URLs.

## Status (2026-12-30)

- Backend of the `syllabus-admin-ui` repo, whose finished screens run on a mock API until this server replaces it.
- Done: 1 foundation, 2 login and account (`/auth`, `/account`).
- Next: 3 subjects, school years and faculty, 4 syllabi, notifications and dashboard, 5 connect the frontend, 6 import the old data.
- Later, in their own sessions: status criteria, file upload, a second database, hosting and real emails.

## Decisions

- MongoDB for now. The owner plans a mix of databases, so only `src/db/` and `*.repository.ts` may import `mongodb` (ESLint checks this).
- Syllabus status will later follow from criteria instead of being set by hand. Until then, copy the current manual status as it is and keep it in one place.
- Login: 5 wrong passwords for one email within 15 minutes means a 15 minute wait. Forgot password: 3 requests per email an hour. Limits per network are looser, because a whole campus can share one address. All are in `src/limits/attempt-limiter.ts`.
- Sessions end after 2 hours without activity and after 12 hours at most. Changing a password logs out the person's other devices.
- Reset links are printed in the terminal until a mail service is chosen. In production they are not, because anyone who reads the log could use them.
- Signup is open to anyone and always creates a faculty account. The first administrator signs up and then gets the role with `pnpm make-admin`.
- The old data is imported in step 6 for testing. The backup never enters Git.

## Open questions (ask the owner, do not assume)

- Which mail service sends the reset links, and where the server is hosted.
- "Open points" in `docs/openapi.yaml`.

## How the pieces fit

- The frontend repo owns the contract. `docs/openapi.yaml` is a copy: change it there first, together with its models and mock, then copy it here.
- The mock in the frontend (`src/mocks/handlers/`) is the example for every rule and message. Its specs show the cases to cover.
- `src/testing/seed.ts` holds the same records and IDs as the mock's seed, so the browser tests can run against this server.
- IDs are UUIDs stored as text in `_id`, so records can move to another kind of database.
- Deleted accounts move to `formerUsers` with only ID, name and department, because syllabi and comments still name them.

- `src/api.ts` puts all routes together. Everything after `requireSession` needs a session and, for changes, the XSRF token.
- The database holds only hashes of session and reset tokens. The XSRF token is worked out from the session token, so it is not stored.

## Reuse before writing

- **Example to copy:** `src/account/` for routes, service and spec.
- **Specs:** `useApi()` runs the whole server on the seed. Its `logIn('chair')` acts like a browser and compares every answer with the contract. `expectError()` checks failures.
- **Request bodies:** `parseBody` and `parseChanges` with the fields in `src/http/request-values.ts`, which give the same messages as the mock.
- **Who is signed in:** `currentUser(res)`.
- **Accounts:** `saveUniqueUser()` for anything that sets an email or employee ID. `UsersRepository.remove()` shows a transaction with a lock.
- **Errors:** the helpers in `src/http/errors.ts`.

## Traps

- Counting records before a change is not safe on its own: two requests can both see the old count. Use a unique index, or a transaction that changes the `locks` record first (see `UsersRepository.remove()`).
- `users.find()` leaves out the password hash. Only `findWithHash()` returns it.
- Never let the time or the answer show whether an email has an account: see `login` and `/forgot-password`.
- Zod runs every check even after one fails. Put `abort: true` on a length limit before a slow pattern.
- `req.body` is undefined when a body is not JSON. Report it as 422 after the 401, 404 and 403 checks.
- MongoDB error messages contain the rejected value, such as an email. `describeError` in `src/logger.ts` hides it.
- `typescript` stays on 6 until `typescript-eslint` supports 7, and `mongodb` on 7 until `mongodb-memory-server-core` moves to 8.
- MongoDB's version is pinned in `package.json` under `config`. Changing it can make the files in `.data/` unreadable: delete that folder and run `pnpm seed` again.
- Git Bash on Windows cannot send Ctrl+C to Node, so `timeout` leaves servers running.

## Working agreements

- Plan first, then build. Atomic commits: each one builds and passes its tests. Messages like `feat(subjects): add subject list`, without attribution or co-author lines.
- Branch from `master` and open a pull request. Commit, push or merge only when the owner asks.
- Text that users see is plain English in sentence case. Comments only say why.
- **Before a pull request:** `pnpm format:check`, `pnpm lint`, `pnpm type-check`, `pnpm test`, `pnpm build`. CI runs the same, and a merge into `master` needs it to pass on an up-to-date branch.
