# Users

Stored accounts, and what administrators and area chairs can do with them. What people do with their own account is in `src/pages/account/DOCS.md`.

## Endpoints

| Request                  | Who                                                  | What it does                                      |
| ------------------------ | ---------------------------------------------------- | ------------------------------------------------- |
| `GET /users`             | Administrators, area chairs                          | One page of users, by name                        |
| `GET /users/:id`         | Administrators, area chairs for their own department | One user                                          |
| `GET /users/:id/syllabi` | Administrators, area chairs for their own department | One page of that user's syllabi                   |
| `PATCH /users/:id`       | Administrators                                       | Changes the employee ID, name, department or role |

The list sorts by `name`, `employeeId`, `department`, `role` or `createdAt`, filters by `department` and `role`, and searches the name, email and employee ID. The list of syllabi is described in `src/pages/syllabi/DOCS.md`.

## Rules

- Roles are `administrator`, `area-chair` and `faculty`. Faculty get 403 on every address here, before the ID or values are checked.
- Area chairs only see users of their own department, which `readableDepartment()` decides. Asking the list for another department gives an empty page, and opening someone from another department is 403.
- `employeeId` has at most 40 characters and `name` 120. `department` is `wmad`, `business-analytics` or `service-management`.
- A change needs at least one known field. The email cannot be changed here, and one that is sent is ignored.
- No two accounts share an email or employee ID. A duplicate is 409 with a message on each field.
- The last administrator cannot get another role: 409 with the message on `role`.
- A new role or department counts from that person's next request.
- Nobody can create or delete someone else's account here yet. Accounts come from signup in `auth`, and people delete their own in `account`.

## Stored data

- Collection `users`, described by `UserRecord` in `src/shared/records.types.ts`. Emails are stored in lowercase.
- The unique indexes on `email` and `employeeId` in `src/db/db.utils.ts` prevent duplicates. `UniqueUsers.save()` turns their refusal into the 409.
- A deleted account moves to `formerUsers` with only its ID, name and department. Its notifications, sessions and reset links are deleted, and its syllabi and comments stay.

Keep to this when changing the code:

- Taking the administrator role away needs `updateWithRole()`. `update()` does not protect the last administrator.
- `updateWithRole()` and `remove()` take the `administrators` lock, so two administrators cannot step down at the same moment.
- `find()`, `findByEmail()` and `page()` leave out the password hash. Only `findWithHash()` returns it, and only for comparing a password.

## Files

- `users.routes.ts`: endpoints, list options and checks of the values
- `users.service.ts`: rules and errors
- `users.repository.ts`: everything that reads or writes accounts, also for `auth` and `account`
- `unique-users.ts`: refuses an email or employee ID that is taken, or the email of a super admin, also for `auth` and `account`
- `user-fields.ts`: checks of the employee ID, name and department, shared with signup and the account page
- `users.utils.ts`: who an area chair may see
- `users.types.ts`: types of this page
- `users.spec.ts`, `users.repository.spec.ts`, `unique-users.spec.ts`, `users.spec.utils.ts`: tests and their helpers

The response shape is `toUser()` in `src/shared/users.utils.ts`, because `auth` and `account` send it too.

## Connections

- `auth`: finds accounts for login and creates them in signup.
- `account`: changes and deletes the signed-in person's own account.
- `syllabi`: gives the list of one author's syllabi.
