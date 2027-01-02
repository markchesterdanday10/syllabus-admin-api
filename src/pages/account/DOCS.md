# Account

What people can do with their own account. Every role can use it, and nobody can reach another account through it.

## Endpoints

| Request                 | Who       | What it does                                   |
| ----------------------- | --------- | ---------------------------------------------- |
| `PATCH /account`        | Signed in | Changes the employee ID, name or department    |
| `PUT /account/email`    | Signed in | Changes the email, with the current password   |
| `PUT /account/password` | Signed in | Changes the password, with the current one     |
| `DELETE /account`       | Signed in | Deletes the account, with the current password |

Reading the own account is `GET /auth/session`, see `src/pages/auth/DOCS.md`.

## Rules

- The profile fields have the same checks as in `users`. At least one is needed, and a role that is sent is ignored.
- Area chairs cannot change their own department, because it decides which users they can see: 403.
- An employee ID or email of another account is 409 with the message on that field.
- The email of a super admin is refused with the same 409, except for that super admin. Super admins are known only by their email, so taking it would make someone else one.
- A wrong current password is 422 on `currentPassword`, and is checked before duplicates.
- After 5 wrong passwords within 15 minutes the person has to wait 15 minutes: 429. This is separate from the limit for login, and the right password starts the count again.
- A new password has 8 to 128 characters and is used exactly as sent.
- A new email makes earlier reset links useless, because they went to the old address.
- A new password ends the person's other sessions and makes earlier reset links useless. The session that made the change stays.
- Deleting the account ends all its sessions. Its syllabi and comments stay, with the person's name.
- The last administrator cannot delete their account: 409.

## Stored data

- This page has no collection of its own. It changes `users` through `usersRepository`, and `src/pages/users/DOCS.md` says what is left of a deleted account.
- An account can be deleted in another tab while a request is handled. `existingAccount()` then answers 401.

## Files

- `account.routes.ts`: endpoints and checks of the values
- `account.service.ts`: rules, and the check of the current password
- `account.utils.ts`: the answer when the account is gone
- `account.types.ts`: types of this page
- `account.spec.ts`: tests

## Connections

- `users`: stores the account and protects the last administrator.
- `auth`: ends sessions, clears the cookies and removes reset links.
- `src/limits/`: counts wrong passwords with the `confirm:user` rule.
