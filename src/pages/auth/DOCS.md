# Auth

Login, signup, sessions and password reset. It also protects every other page: `requireSession` lets only signed-in people through, and `requireRole()` only certain roles.

## Endpoints

| Request                      | Who       | What it does                                   |
| ---------------------------- | --------- | ---------------------------------------------- |
| `POST /auth/login`           | Everyone  | Signs in                                       |
| `POST /auth/signup`          | Everyone  | Creates a faculty account and signs in         |
| `POST /auth/forgot-password` | Everyone  | Sends a reset link if the email has an account |
| `POST /auth/reset-password`  | Everyone  | Sets a new password with the token of a link   |
| `GET /auth/session`          | Signed in | The signed-in user                             |
| `POST /auth/logout`          | Signed in | Ends the session                               |

## Rules

### Login and signup

- A wrong password and an unknown email give the same 401 and take the same time. Keep it that way, so login never shows whether an email has an account.
- Signup always creates a faculty account, and a role that is sent is ignored. An administrator can change the role later.
- An email or employee ID that is in use is 409, and one answer names every value in use. Signup therefore does show that an email is in use, which is why refused signups count towards its limit.
- The email of a super admin is refused with the same 409, also when that person has no account yet.
- Signup will be removed once super admins can create accounts, see `MEMORY.md`.

### Sessions

- A session ends after 2 hours without a request, and after 12 hours at most.
- Logging in always makes a new session and ends the one the browser had.
- The `sid` cookie holds the session token, and scripts cannot read it. The `XSRF-TOKEN` cookie is for the frontend, which sends its value back in the `X-XSRF-TOKEN` header.
- Signed-in requests that change data need that header, otherwise they are 403. The four public endpoints do not.
- Both cookies need HTTPS in production.
- The user is read again on every request, so a new role or a deleted account counts at once.

### Password reset

- `forgot-password` always answers 204 to a valid request and does not wait for the email, so neither the answer nor the time shows who has an account. Only too many requests are refused.
- A link works once and for one hour. A wrong, used or expired one is 422 on `token`.
- The address in the link comes from the `appUrl` setting, never from the request, which could name another site.
- A new password ends all sessions of that person, makes their other links useless and ends a wait after wrong passwords.
- No mail service is chosen yet. `src/mail/mailer.ts` prints the link in the terminal in development and sends nothing in production.

### Limits

Too many attempts are 429, checked after the values. The numbers are in `src/limits/attempt-rules.ts`.

| What is counted                 | Limit | Within     |
| ------------------------------- | ----- | ---------- |
| Wrong passwords for one email   | 5     | 15 minutes |
| Wrong passwords for one network | 100   | 15 minutes |
| Signups from one network        | 50    | 1 hour     |
| Reset requests for one email    | 3     | 1 hour     |
| Reset requests from one network | 50    | 1 hour     |

The limits per network are high, because a whole campus can share one address.

## Stored data

- Collections `sessions` and `passwordResets`, described by `SessionRecord` and `PasswordResetRecord` in `src/shared/records.types.ts`. The database deletes expired records itself, but not at once, so every read checks the time too.
- Only hashes of the session and reset tokens are stored, so reading the database is not enough to use them.
- The XSRF token is worked out from the session token, so it is not stored.
- Passwords are stored as Argon2id hashes in `users`.

## Files

- `auth.routes.ts`: login, signup, session and logout
- `auth.service.ts`: rules of login and signup
- `password-reset.routes.ts`, `password-reset.service.ts`: both steps of a password reset
- `password-resets.repository.ts`: reads and writes `passwordResets`
- `session-guard.ts`: the `SessionGuard` with `requireSession`, `requireRole()` and the cookies, which the routes of other pages get too
- `sessions.ts`: starts, extends and ends sessions
- `sessions.repository.ts`: reads and writes `sessions`
- `tokens.utils.ts`: makes, hashes and compares tokens
- `cookies.utils.ts`: reads a cookie
- `auth.types.ts`: types of this page
- `auth.spec.ts`, `password-reset.spec.ts`, `auth.spec.utils.ts`: tests and their helpers

## Connections

- `src/api.ts` puts the public endpoints before `requireSession` and everything else after it, so a new route is protected unless it is moved up.
- `users`: finds and creates accounts.
- `account`: ends sessions and removes reset links when an email or password changes.
- Every page: `currentUser(res)` in `src/shared/session.utils.ts` gives the signed-in user.
