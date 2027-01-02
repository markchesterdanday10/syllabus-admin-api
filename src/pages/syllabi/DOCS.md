# Syllabi

The syllabi that faculty write and that administrators and area chairs review. Only the list of one author's syllabi works so far. The rest is the next step in `MEMORY.md`.

## Endpoints

This page has no routes of its own yet. Its list is served by the users page:

| Request                  | Who                                                  | What it does                             |
| ------------------------ | ---------------------------------------------------- | ---------------------------------------- |
| `GET /users/:id/syllabi` | Administrators, area chairs for their own department | One author's syllabi, last changed first |

The list sorts by `updatedAt`, `createdAt`, `title`, `status` or `author`, filters by `status`, `subjectId` and `schoolYearId`, and searches the title, author name and course code.

## Not built yet

`docs/openapi.yaml` describes these under the `Syllabi` tag, with who may use them:

- `/syllabi` and `/syllabi/:id`: list, create, read, edit and delete
- `/syllabi/:id/status`: set the review status
- `/syllabi/:id/versions`: past versions
- `/syllabi/:id/comments`: read and add comments

Keep to this when building them:

- Saving a syllabus must take the `syllabus-references` lock before it looks up the subject and school year. Otherwise either can be deleted at the same moment.
- Use `syllabusList` for every list of syllabi, so they all sort, filter and search the same way.
- Keep the status in one place, because it will later follow from criteria instead of being set by hand.
- Area chairs are limited to their own department for users only, not for syllabi.
- Take `Syllabi` out of `NOT_BUILT` in `src/docs/docs.utils.ts` once the routes work.

## Rules

- `status` is `needs-review`, `needs-revisions` or `approved`.
- The author in the address decides whose syllabi are listed, and nothing in the query can change that.
- The author, subject and school year are read together with each syllabus, so a new name shows everywhere.
- Syllabi of a deleted account stay and still show the author's name and department.

## Stored data

- Collection `syllabi`, described by `SyllabusRecord` in `src/shared/records.types.ts`. It holds only the IDs of the author, subject and school year.
- Authors come from `users`, or from `formerUsers` once their account is deleted.
- `file` only describes a file. Storing files comes later.
- `syllabusVersions` and `comments` exist in the database, but no route reads them yet.

## Files

- `syllabi.service.ts`: what other pages may ask for
- `syllabi.repository.ts`: reads `syllabi` with the author, subject and school year
- `syllabus-list.ts`: options of every list of syllabi
- `syllabi.types.ts`: types of this page

The response shape is `toSyllabus()` in `src/shared/syllabi.utils.ts`, because the users page needs it. The list is tested in `src/pages/users/users.spec.ts`.

## Connections

- `users`: serves the list and decides which authors an area chair may open.
- `subjects`, `school-years`: cannot delete a record that a syllabus uses.
