# Subjects

The subjects that syllabi are written for. Everyone who is signed in can read them, and administrators edit them. This page is the example to copy for a list with editing.

## Endpoints

| Request                | Who            | What it does                                    |
| ---------------------- | -------------- | ----------------------------------------------- |
| `GET /subjects`        | Signed in      | One page of subjects, by course code            |
| `GET /subjects/:id`    | Signed in      | One subject                                     |
| `POST /subjects`       | Administrators | Adds a subject                                  |
| `PUT /subjects/:id`    | Administrators | Replaces all values of a subject                |
| `DELETE /subjects/:id` | Administrators | Deletes a subject that no current syllabus uses |

The list sorts by `courseCode`, `title`, `creditUnits` or `createdAt`, and searches the course code and title. It has no filters.

## Rules

- `courseCode` has at most 20 characters, `title` 200 and `description` 5000. All three are required and lose the spaces around them.
- `creditUnits` is a number from 0.5 to 12 in steps of 0.5.
- No two subjects share a course code, and "web 101" is the same as "WEB 101". A duplicate is 409 with the message on `courseCode`.
- A subject that a syllabus uses cannot be deleted: 409. One that only a past version of a syllabus names can be, because versions keep a copy.
- The role is checked before the ID, and the ID before the values.

## Stored data

- Collection `subjects`, described by `SubjectRecord` in `src/shared/records.types.ts`.
- The unique index on `courseCode` in `src/db/db.utils.ts` is what prevents duplicates. `saveUnique()` turns its refusal into the 409.
- Deleting takes the `syllabus-references` lock, so nobody can save a syllabus for the subject at the same moment.

## Files

- `subjects.routes.ts`: endpoints, list options and checks of the values
- `subjects.service.ts`: rules and errors
- `subjects.repository.ts`: reads and writes `subjects`, and looks in `syllabi` before deleting
- `subjects.utils.ts`: response shape and error messages
- `subjects.types.ts`: types of this page
- `subjects.spec.ts`, `subjects.spec.utils.ts`: tests and their helpers

## Connections

- `auth`: `requireRole()` keeps everyone but administrators from making changes.
- `syllabi`: each syllabus names one subject and shows its current course code and title.
