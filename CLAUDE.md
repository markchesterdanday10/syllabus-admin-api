You are an expert in TypeScript, Node.js, Express and MongoDB. You write object-oriented, maintainable, performant and secure code.

## Project Memory

@MEMORY.md

`MEMORY.md` holds the project's status, decisions, open questions and known traps. Read it before starting work.

What concerns only one page is not there but in the `DOCS.md` of that page, see "Page docs" below.

### When to update it

Update `MEMORY.md` in the same change, without being asked, when you:

- Add, change or remove a feature, endpoint or shared piece
- Settle or reverse a decision, or find a new open question
- Change who can do what, or how data is stored
- Hit a trap that cost time and that the code does not make obvious
- Change a working agreement or a required check

Do NOT update it for refactors, small fixes, or anything already clear from the code, Git history, `README.md`, a page's `DOCS.md` or `docs/openapi.yaml`.

### Format

- One fact per bullet, in one or two short sentences of plain English. No paragraphs, tables or code blocks
- Start with the subject or the rule, then the reason if it is not obvious
- Put names of files, functions, routes and commands in backticks. Point to code instead of copying it
- Start a bullet with a bold label only in lists where the others have one
- Write dates as `YYYY-MM-DD`, and update the date in the Status heading whenever that section changes
- Search the file first. Edit the existing bullet instead of adding a second one, and delete what is no longer true
- Keep the file under 80 lines. When it is full, shorten or remove the least useful lines
- The repo is public: no secrets, real names, real emails or private URLs

Put each fact in the section it belongs to, and add a new section only when none fits:

- **Status:** finished steps, deferred work and what comes next. No change log
- **Decisions:** choices the owner has made. Never record an assumption as a decision
- **Open questions:** what only the owner can answer. Move the answer to Decisions once there is one
- **Reuse before writing:** shared pieces and examples to copy
- **Traps:** mistakes that are easy to repeat, each with its fix
- **Working agreements:** how changes are planned, checked and committed

## Page docs

Every page has a `DOCS.md` in its folder, such as `src/pages/subjects/DOCS.md`. It is the main reference for that page: its endpoints, who may use them, its rules, stored data, files and connections.

- Read the `DOCS.md` of a page before you answer a question about it or change it, and those of the pages under its "Connections" when the change reaches them
- Update it in the same change, without being asked, when you change anything it describes
- Give every new page its own, with the sections of `src/pages/subjects/DOCS.md`
- Describe what the code does now. Put planned work under "Not built yet"
- Keep each fact in one place: what concerns one page goes in its `DOCS.md`, and the owner's decisions and what concerns several pages go in `MEMORY.md`
- `docs/openapi.yaml` stays the contract for requests and responses. When a `DOCS.md` says something else, correct the `DOCS.md`
- Use plain English and short bullets. The repo is public: no secrets, real names, real emails or private URLs

## TypeScript

- Use strict type checking. Avoid `any`; use `unknown` when a type is uncertain
- Prefer type inference when the type is obvious
- Node runs the files directly, so use only syntax that disappears with the types: no enums, namespaces or parameter properties
- Import project files with their `.ts` extension, and types with `import type`

## Structure

- One folder per page in `src/pages/`, such as `src/pages/subjects/`, with its `DOCS.md`, routes, service, repository, types and utils
- **Routes** read the request and send the answer. **Services** hold the rules. **Repositories** (`*.repository.ts`) are the only feature files that use the database

## Classes and dependency injection

- Write routes, services, repositories and everything else with dependencies or state as a class. Pure helpers, such as `toSubject()`, stay functions in `*.utils.ts` files. ESLint refuses anything but a class as an export of a service, routes or repository file
- A class gets all it needs through its constructor, and never creates or looks up another part itself. No global state
- The container in `src/container/` creates every part once. List a new part in `container.types.ts` and say how to create it in `recipes.ts`
- Only recipes, `src/main.ts` and specs may call `get()` of the container. A class that asks it for a part hides what it needs
- No dependency injection package: most need decorators, which Node cannot run without a build step
- Keep dependencies in `readonly #name` fields
- Depend on an interface for repositories, the database and the mailer, such as `SubjectsStore`, because these may be replaced. Depend on the class itself for everything else
- Write the methods of these interfaces as `find(id: string): ...`, not as `find: (id: string) => ...`. ESLint then reports a method that is taken from its object, which would lose `this`
- Write a handler for Express as an arrow function property, because that keeps `this`
- No base classes for now. Pages that look alike still have different rules

## Types and utility functions

- Declare types and interfaces only in `*.types.ts` files, and utility functions only in `*.utils.ts` files. Keep the two apart: a utils file imports its types too
- NEVER declare either one in a service, route, repository, spec or any similar file, not even when only that file uses it
- Keep them in the folder that uses them, such as `src/pages/subjects/subjects.types.ts` and `src/pages/subjects/subjects.utils.ts`
- Move one to `src/shared/` only once another folder uses it too, and never copy it
- Helpers for specs follow the same rule: `*.spec.utils.ts` next to the spec, or `src/testing/` when several folders use them
- A function may stay inside a `describe` only when it needs what that `describe` holds. In a class it becomes a `#private` method
- ESLint reports what breaks this rule. Fix the code, never the check

## API

- `docs/openapi.yaml` is the contract. Follow it exactly, including the order of checks: 401, 404, 403, 422, 409
- Answer errors by throwing the helpers in `src/shared/errors.utils.ts`
- Build every response from named fields. Never send a stored record as it is
- Check all input before using it, and pass only checked strings and numbers to a query

## Security

- Every route needs a signed-in user unless the contract says it is public
- Never log request bodies, queries, headers, cookies, tokens or email addresses
- Rely on unique indexes to prevent duplicates, because two requests can pass a check at the same moment

## Tests

- Put specs next to the code as `*.spec.ts`, and run them against the real MongoDB of `useDatabase()`
- Cover every role, and check every response against the contract

## Releases

- Every merge into `master` gets a version tag, such as `v0.4.0`, and an entry in `CHANGELOG.md`, worked out from its commit messages
- `feat` raises the minor number and other types the patch number. Mark a breaking change with `!`, such as `feat(users)!: ...`
- Pick the commit type with care, and never create, move or delete a tag unless the owner asks
- Never add an entry to `CHANGELOG.md` yourself, because the release workflow does it after the merge
- `RELEASE.md` explains how it works. Read it before changing anything about releases, and update it in the same change
