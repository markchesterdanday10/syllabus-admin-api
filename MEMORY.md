# Project memory: syllabus-admin-api

For AI assistants. Holds only what the code does not make obvious. Not repeated here: coding rules (`CLAUDE.md`), setup, commands and folders (`README.md`), API details (`docs/openapi.yaml`).

**Before editing:** follow "Project Memory" in `CLAUDE.md`, which says when to update this file and in what format. This repo is public: no secrets, real names, real emails or private URLs.

## Status (2027-01-02)

- Backend of the `syllabus-admin-ui` repo, whose finished screens run on a mock API until this server replaces it.
- Done: 1 foundation, 2 login and account (`/auth`, `/account`), 3 subjects, school years and faculty (`/subjects`, `/school-years`, `/users`).
- Next: 4 syllabi, notifications and dashboard, 5 connect the frontend, 6 fit the old data to the schema. It is already in the local database as it is.
- Later, in their own sessions: status criteria, file upload, a second database, hosting and real emails.

## Decisions

- MongoDB for now, which `pnpm db` runs in Docker for development. The owner plans a mix of databases, so only `src/db/` and `*.repository.ts` may import `mongodb` (ESLint checks this).
- Syllabus status will later follow from criteria instead of being set by hand. Until then, copy the current manual status as it is and keep it in one place.
- Login: 5 wrong passwords for one email within 15 minutes means a 15 minute wait. Forgot password: 3 requests per email an hour. Limits per network are looser, because a whole campus can share one address. All are in `src/limits/attempt-rules.ts`.
- Sessions end after 2 hours without activity and after 12 hours at most. Changing a password logs out the person's other devices.
- Reset links are printed in the terminal until a mail service is chosen. In production they are not, because anyone who reads the log could use them.
- Super admins are the emails in the `superAdmins` setting, not a stored role. Only they will create accounts, and signup, which always creates a faculty account, will be removed.
- Settings come from the `config` package, not from `.env` files. Secrets go in `config/local.json`, which Git ignores, never in `config/default.json`.
- The old data is for testing. It is first copied as it is and fitted to the schema later. The export never enters Git.
- Every merge into `master` gets a version tag and an entry in `CHANGELOG.md`, see `RELEASE.md`. Only the deploy key of the release workflow may push to `master` directly.
- Types, interfaces and utility functions are never declared in services, specs or similar files. "Types and utility functions" in `CLAUDE.md` says where they go, and ESLint checks it.

## Open questions (ask the owner, do not assume)

- How the first super admin gets an account with a real password on a hosted database. `pnpm seed` only creates the local one.
- Which mail service sends the reset links, where the server is hosted, and "Open points" in `docs/openapi.yaml`.

## How the pieces fit

- The frontend repo owns the contract. `docs/openapi.yaml` is a copy: change it there first, together with its models and mock, then copy it here.
- The mock in the frontend (`src/mocks/handlers/`) is the example for every rule and message. Its specs show the cases to cover.
- `src/testing/seed-data.ts` holds the same records and IDs as the mock's seed, so the browser tests can run against this server.
- `/docs` shows the contract with Swagger, except in production. `src/docs/docs.utils.ts` adds the login example and marks what is not built yet.
- The old Firebase data is in `firebase_*` collections of the local database, which `pnpm seed` leaves alone. `_id` is the Firebase key, and `parentKey` is the post of a comment or history record.
- IDs are UUIDs stored as text in `_id`, so records can move to another kind of database.
- Deleted accounts move to `formerUsers` with only ID, name and department, because syllabi and comments still name them.
- `src/api.ts` puts all routes together. Everything after `requireSession` needs a session and, for changes, the XSRF token.
- The database holds only hashes of session and reset tokens. The XSRF token is worked out from the session token, so it is not stored.
- Area chairs only see users of their own department, which `readableDepartment()` in `src/pages/users/` decides. This does not apply to syllabi.
- `syllabiRepository` reads the author, subject and school year together with each syllabus, so a new name shows everywhere.

## Reuse before writing

- **Example to copy:** `src/pages/subjects/` for a list with editing, from routes to spec.
- **Lists:** `listQuery()`, `parseListQuery()` and `toPage()` in `src/shared/list-query.utils.ts`, with `findPage()` in `database.utils.ts` there. They sort, search and page exactly like the mock.
- **Roles:** `requireRole()` before the handler, so 403 comes before 404.
- **Specs:** `useApi()` runs the whole server on the seed. Its `logIn('chair')` acts like a browser and compares every answer with the contract. `expectError()` checks failures, and `newUser()` and `newSubject()` make records.
- **Request bodies:** `parseBody` and `parseChanges` with the fields in `src/shared/request-values.utils.ts`, which give the same messages as the mock.
- **Who is signed in:** `currentUser(res)`.
- **Unique values:** `saveUnique()`, or `saveUniqueUser()` for an email or employee ID.
- **Rules about other records:** a transaction that calls `lock()` first, as in `SubjectsRepository.remove()`.

## Traps

- Counting records before a change is not safe on its own: two requests can both see the old count. Use a unique index, or a transaction that calls `lock()` first.
- Saving a syllabus must take the `syllabus-references` lock before it looks up the subject and school year. Otherwise either can be deleted at the same moment.
- A new route must be in `docs/openapi.yaml`, and its tag must leave `NOT_BUILT` in `src/docs/docs.utils.ts`. `docs.spec.ts` fails otherwise.
- A filter field that is `undefined` does not limit a query. Never pass a rule about access that way.
- Taking the administrator role away needs `updateWithRole()`. `update()` does not protect the last administrator.
- `users.find()` leaves out the password hash. Only `findWithHash()` returns it.
- Never let the time or the answer show whether an email has an account: see `login` and `/forgot-password`.
- Zod runs every check even after one fails. Put `abort: true` on a length limit before a slow pattern.
- `req.body` is undefined when a body is not JSON. Report it as 422 after the 401, 404 and 403 checks.
- MongoDB error messages contain the rejected value, such as an email. `describeError` in `src/shared/utils/logger.utils.ts` hides it.
- `typescript` stays on 6 until `typescript-eslint` supports 7, and `mongodb` on 7 until `mongodb-memory-server-core` moves to 8.
- Never run `docker compose down -v`. It deletes the old Firebase data too, and the script that copied it is gone.
- Some old Firebase comments and posts name a post or user that no longer exists. Uploaded files are not in the export, only their paths.
- Git Bash on Windows cannot send Ctrl+C to Node, so `timeout` leaves servers running.

## Working agreements

- Plan first, then build. Atomic commits: each one builds and passes its tests. Messages like `feat(subjects): add subject list`, without attribution or co-author lines.
- Branch from `master` and open a pull request. Commit, push or merge only when the owner asks.
- Text that users see is plain English in sentence case. Comments only say why.
- **Before a pull request:** `pnpm format:check`, `pnpm lint`, `pnpm type-check`, `pnpm test`, `pnpm build`. `.husky/pre-push` runs the first three and CI the last two, which a merge into `master` needs to pass on an up-to-date branch.
