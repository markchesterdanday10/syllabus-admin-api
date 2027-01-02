# School years

The school years that syllabi belong to. Everyone who is signed in can read them, and administrators edit them.

## Endpoints

| Request                    | Who            | What it does                                |
| -------------------------- | -------------- | ------------------------------------------- |
| `GET /school-years`        | Signed in      | One page of school years, newest first      |
| `GET /school-years/:id`    | Signed in      | One school year                             |
| `POST /school-years`       | Administrators | Adds a school year                          |
| `PUT /school-years/:id`    | Administrators | Replaces the dates and status               |
| `DELETE /school-years/:id` | Administrators | Deletes a school year that no syllabus uses |

The list sorts by `startDate`, `title` or `createdAt`, filters by `status` and searches the title.

## Rules

- Administrators fill in `startDate`, `endDate` and `status`. The title is made from the years of the dates, such as "SY 2030-2031".
- Dates are calendar days written as `YYYY-MM-DD`, and the end date must be after the start date.
- `status` is `open` or `closed`. It changes nothing on this page. Once syllabi can be saved, a new one will need an open school year.
- No two school years share a title, so the same pair of years is refused even with other days. Nobody types the title, so the 409 puts its message on `startDate`.
- A school year that a syllabus uses cannot be deleted: 409.
- The role is checked before the ID, and the ID before the values.

## Stored data

- Collection `schoolYears`, described by `SchoolYearRecord` in `src/shared/records.types.ts`.
- Dates are stored as text, so a time zone cannot move them to another day.
- The unique index on `title` in `src/db/db.utils.ts` is what prevents duplicates. `saveUnique()` turns its refusal into the 409.
- Deleting takes the `syllabus-references` lock, so nobody can save a syllabus for the year at the same moment.

## Files

- `school-years.routes.ts`: endpoints, list options and checks of the values
- `school-years.service.ts`: rules and errors
- `school-years.repository.ts`: reads and writes `schoolYears`, and looks in `syllabi` before deleting
- `school-years.utils.ts`: the title, response shape and error messages
- `school-years.types.ts`: types of this page
- `school-years.spec.ts`, `school-years.spec.utils.ts`: tests and their helpers

## Connections

- `auth`: `requireRole()` keeps everyone but administrators from making changes.
- `syllabi`: each syllabus belongs to one school year and shows its current title.
