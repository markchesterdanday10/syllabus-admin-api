# Changelog

Every merge into `master`, newest first. The release workflow writes this file, and `RELEASE.md`
explains how. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.2.4](https://github.com/markchesterdanday10/syllabus-admin-api/compare/v0.2.3...v0.2.4) - 2027-01-02

**Merged [#15](https://github.com/markchesterdanday10/syllabus-admin-api/pull/15):** refactor: move to classes with dependency injection\
Branch `refactor/oop` · Commit [`2769698`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/276969828664a373eb2012f679a2dea5298344c0) · Author [@markchesterdanday10](https://github.com/markchesterdanday10)

### Changed

- require classes with constructor injection ([`6bc98a3`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/6bc98a3ab6a53d0496c9f624f396f12dfbf6a8a9))
- **mail:** make the mailer a class ([`caa282f`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/caa282f0da8aa3879edf3c3762a0a4c360961a00))
- **limits:** make the attempt limiter and its repository classes ([`842598a`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/842598affa4cb66c72d50bcd0bc4cabc066f1aa1))
- **users:** make the users repository a class behind an interface ([`14140c6`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/14140c6c521ebb56efa635269d0467e07fa16b86))
- **users:** inject the check for unique emails and employee IDs ([`d1de769`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/d1de769004d97ccd2c4c7c1af0fff2af2326a5e7))
- **syllabi:** make the service and repository classes ([`823ff6c`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/823ff6cc18e74cee9ad357460cb9acdf4134ac76))
- **auth:** make the sessions and their repository classes ([`6263871`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/6263871a7330b905684a8120dfaf35ded4010331))
- **auth:** inject the session guard into the routes that check roles ([`56d9401`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/56d9401af52819be89aaa364bf7f9b073c2ead7d))
- **subjects:** make the routes, service and repository classes ([`d2e1ddd`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/d2e1dddb0812f8882487e273b981ab4a3f402adf))
- **school-years:** make the routes, service and repository classes ([`079056c`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/079056c1bd991d719a83ca8a71701fd1bf31a2d5))
- **users:** make the routes and service classes ([`4d63027`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/4d63027c4d5c1e521c28c244f54cee281d611c51))
- **auth:** make the password reset classes ([`bc28035`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/bc28035b9d6482fc48be4d6102203e8035a05eea))
- **auth:** make the login and session routes and their service classes ([`6368ece`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/6368ece7cdb4155be8dec2d3abcd21a2458826dc))
- **account:** make the routes and service classes ([`37bf99a`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/37bf99a029907f95afcf70e12f596f640a1d4a32))
- **db:** make the database connection a class ([`2b26b21`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/2b26b210c50b3a1078efa3def87484f5d44a2c02))
- **docs:** make the documentation routes a class ([`ab7a214`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/ab7a214dabe9586faa21f676911c39b8ccb5dde6))
- **http:** make the request log and error handler classes ([`c8b145c`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/c8b145cabe79d36e03dbdf12d28813388de50007))
- make the app a class that gets its middleware ([`445970f`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/445970fe67ae7a36534e39758b91e54c0c1287df))
- create every part of the server in a container ([`124ebb5`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/124ebb5c12e5ea42cca41e198d4cac52f04dbd66))
- make the server a class that the container creates ([`b8dd832`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/b8dd832bff48a2e003693eb88f8faf061069589e))
- **eslint:** only allow classes in services, routes and repositories ([`2769698`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/276969828664a373eb2012f679a2dea5298344c0))

## [0.2.3](https://github.com/markchesterdanday10/syllabus-admin-api/compare/v0.2.2...v0.2.3) - 2027-01-02

**Merged [#14](https://github.com/markchesterdanday10/syllabus-admin-api/pull/14):** Agent/mongodb agent skills\
Branch `agent/mongodb-agent-skills` · Commit [`302dcde`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/302dcde1e1511f5952f305b5834f8c68a79310b1) · Author [@markchesterdanday10](https://github.com/markchesterdanday10)

### Changed

- **mongodb:** installed mongodb agent skills ([`302dcde`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/302dcde1e1511f5952f305b5834f8c68a79310b1))

## [0.2.2](https://github.com/markchesterdanday10/syllabus-admin-api/compare/v0.2.1...v0.2.2) - 2027-01-02

**Merged [#13](https://github.com/markchesterdanday10/syllabus-admin-api/pull/13):** refactor: remove the seed data\
Branch `refactor/remove-seed-data` · Commit [`0d2b551`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/0d2b551f1bb204bb4cc6bf0d3a34eb5b0e95bdbe) · Author [@markchesterdanday10](https://github.com/markchesterdanday10)

### Changed

- remove the seed data ([`0d2b551`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/0d2b551f1bb204bb4cc6bf0d3a34eb5b0e95bdbe))

## [0.2.1](https://github.com/markchesterdanday10/syllabus-admin-api/compare/v0.2.0...v0.2.1) - 2027-01-02

**Merged [#12](https://github.com/markchesterdanday10/syllabus-admin-api/pull/12):** refactor: move the pages into src/pages and document each one\
Branch `refactor/pages-folder` · Commit [`ddc8a86`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/ddc8a86383a9e64bb1657dba57a913690667e117) · Author [@markchesterdanday10](https://github.com/markchesterdanday10)

### Changed

- **subjects:** move subjects into src/pages ([`215f9f0`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/215f9f03665be7ceec0a3553a64bfadb89ac1884))
- **school-years:** move school-years into src/pages ([`fafdcbe`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/fafdcbe3d91db5d89b62d55db2bdcef115ca5e71))
- **account:** move account into src/pages ([`86157a2`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/86157a22c7dd8aca39c41017f8fee6e6d301c502))
- **users:** move users into src/pages ([`8c0956c`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/8c0956c1e7194ffff20c4354e4705b8479594d70))
- **syllabi:** move syllabi into src/pages ([`2cfcd93`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/2cfcd93811b1c40c3c7e519604548999978a6432))
- **auth:** move auth into src/pages ([`09df35a`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/09df35a4b9be49ce325b760a5d7afa0b163ff889))
- describe the src/pages folder ([`51ce008`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/51ce00862527121418d895beaa3ad489b2587df9))
- add a DOCS.md for every page as its main reference ([`ddc8a86`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/ddc8a86383a9e64bb1657dba57a913690667e117))

## [0.2.0](https://github.com/markchesterdanday10/syllabus-admin-api/compare/v0.1.3...v0.2.0) - 2027-01-02

**Merged [#11](https://github.com/markchesterdanday10/syllabus-admin-api/pull/11):** feat: move settings to config and recognize super admins by email\
Branch `refactor/config-package` · Commit [`0ebdb8a`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/0ebdb8a72db45995152bd49a3bdc699efba0de73) · Author [@markchesterdanday10](https://github.com/markchesterdanday10)

### Added

- **users:** recognize super admins by email ([`0ebdb8a`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/0ebdb8a72db45995152bd49a3bdc699efba0de73))

### Changed

- moved logger to shared/utils ([`c8c605f`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/c8c605f4d89c658de9fa200b60e648db490b7b04))
- **config:** read settings with the config package ([`3cee5e6`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/3cee5e68caf726e9d51b44f37b367b7cfed0e0ae))
- remove the health check ([`af6a005`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/af6a005d4759d37b058e96db7a34d03f1218eea2))
- remove the make-admin command ([`6ec572f`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/6ec572fbf08ed0239b0fdac2f3e2f9ca74a7bbfa))

## [0.1.3](https://github.com/markchesterdanday10/syllabus-admin-api/compare/v0.1.2...v0.1.3) - 2027-01-01

**Merged [#10](https://github.com/markchesterdanday10/syllabus-admin-api/pull/10):** build: run the local database in Docker\
Branch `build/docker-database` · Commit [`3502963`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/3502963bf968be446074a4054023533ff891037d) · Author [@markchesterdanday10](https://github.com/markchesterdanday10)

### Changed

- run the local database in Docker ([`049c8d6`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/049c8d67fa8582fd3d49ce4fff6ed8641ddecc36))
- record where the old Firebase data is ([`3502963`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/3502963bf968be446074a4054023533ff891037d))

## [0.1.2](https://github.com/markchesterdanday10/syllabus-admin-api/compare/v0.1.1...v0.1.2) - 2026-12-30

**Merged [#9](https://github.com/markchesterdanday10/syllabus-admin-api/pull/9):** ci: only run the tests and the build\
Branch `ci/test-and-build-only` · Commit [`08e2e95`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/08e2e95c6cf1cca56aef4060d314b2f26a3aa17b) · Author [@markchesterdanday10](https://github.com/markchesterdanday10)

### Changed

- check the formatting and lint before every push too ([`33ff457`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/33ff457e3a724f62f5a44412aaf00b26eb4e1d54))
- only run the tests and the build ([`08e2e95`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/08e2e95c6cf1cca56aef4060d314b2f26a3aa17b))

## [0.1.1](https://github.com/markchesterdanday10/syllabus-admin-api/compare/v0.1.0...v0.1.1) - 2026-12-30

**Merged [#8](https://github.com/markchesterdanday10/syllabus-admin-api/pull/8):** ci: record every merge into master in the changelog\
Branch `ci/changelog` · Commit [`edfb404`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/edfb40441f1fc061cce76ef9014ee440f6de0422) · Author [@markchesterdanday10](https://github.com/markchesterdanday10)

### Changed

- add a script that describes a version for the changelog ([`faca77a`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/faca77a744b070fbc1112fed47d44af0b081500b))
- add a changelog of the versions so far ([`7d0630a`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/7d0630a386fe70511cc3cc26e9e59e83f38e2314))
- record every merge into master in the changelog ([`edfb404`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/edfb40441f1fc061cce76ef9014ee440f6de0422))

## [0.1.0](https://github.com/markchesterdanday10/syllabus-admin-api/releases/tag/v0.1.0) - 2026-12-30

**Merged [#1](https://github.com/markchesterdanday10/syllabus-admin-api/pull/1):** feat: build the foundation of the API\
Branch `feat/foundation` · Commit [`aa908a5`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/aa908a56c2bc44e134d52185a8670c4376fb1442) · Author [@markchesterdanday10](https://github.com/markchesterdanday10)

**Merged [#2](https://github.com/markchesterdanday10/syllabus-admin-api/pull/2):** feat: add login, signup and accounts\
Branch `feat/login-account` · Commit [`198bcec`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/198bcec3a978a1faa866c76e95d126850650cf04) · Author [@markchesterdanday10](https://github.com/markchesterdanday10)

**Merged [#4](https://github.com/markchesterdanday10/syllabus-admin-api/pull/4):** ci: add the Claude workflows\
Branch `ci/claude-workflows` · Commit [`4f0624b`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/4f0624bcde9d4e31aca79865a85553146a96c13e) · Author [@markchesterdanday10](https://github.com/markchesterdanday10)

**Merged [#3](https://github.com/markchesterdanday10/syllabus-admin-api/pull/3):** feat: add subjects, school years, users and API documentation\
Branch `feat/subjects-school-years-faculty` · Commit [`ad1d241`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/ad1d2412650eaa7bc6a198bb0e43940599714bb9) · Author [@markchesterdanday10](https://github.com/markchesterdanday10)

**Merged [#5](https://github.com/markchesterdanday10/syllabus-admin-api/pull/5):** Revert "feat: add subjects, school years, users and API documentation"\
Branch `revert-3-feat/subjects-school-years-faculty` · Commit [`2a3bfe9`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/2a3bfe99b842f1045d8e7d76b213966d4ae16985) · Author [@markchesterdanday10](https://github.com/markchesterdanday10)

**Merged [#6](https://github.com/markchesterdanday10/syllabus-admin-api/pull/6):** feat: add subjects, school years, users and API documentation\
Branch `feat/subjects-school-years-faculty-2` · Commit [`b584ede`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/b584edebb763564921cdd9f6efcf50293d85c1ae) · Author [@markchesterdanday10](https://github.com/markchesterdanday10)

**Merged [#7](https://github.com/markchesterdanday10/syllabus-admin-api/pull/7):** ci: tag every merge into master with a version\
Branch `ci/release-tags` · Commit [`a1dcc15`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/a1dcc1565dd06b09349f7f4bb8a59634ae33e950) · Author [@markchesterdanday10](https://github.com/markchesterdanday10)

### Added

- read and check the settings at start ([`a092b03`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/a092b03e90086a8d9abb2e92f8b0ac78b91a7a99))
- log without personal data ([`c9009bb`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/c9009bbb16e82d119fcd9448852c8e1842442440))
- serve requests with the contract's error format ([`f771bf3`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/f771bf355b09625492172642349f3ed3f076fe6b))
- run a local MongoDB with pnpm db ([`b73e0b9`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/b73e0b9d3421d735e82b842bb020c3ef31867723))
- connect to MongoDB and report health ([`e8a6c09`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/e8a6c0976262dead5a8a2fbefc5af117dac74222))
- hash passwords with Argon2id ([`feebb82`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/feebb82a1e24bf83feb03bf428d079c8cb640244))
- fill the local database with made-up data ([`e9cae88`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/e9cae8820db15d59562c21bb0d0b135805a27790))
- answer 429 after too many attempts ([`ec786ec`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/ec786ecb9498f5cf89318e09c54b56cd0e2c27b9))
- check request bodies ([`c344efd`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/c344efd8894cafe1b0868173e9bb56bbf2b85fdf))
- **users:** store accounts with unique emails and employee IDs ([`a84d6b5`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/a84d6b5f3fb2fee32868a1eda7af1f94f07a4e51))
- **limits:** limit repeated attempts ([`36b0c12`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/36b0c1240a8f3c652a0540a573c69c36541e90ac))
- **auth:** add login, signup and sessions ([`c9d1bc2`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/c9d1bc2384bf48251521cbfe3122bbbd1acb6133))
- **auth:** reset a forgotten password by link ([`fb4eca7`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/fb4eca7e85ab85122dd18568b11bf26e7c3e1fcb))
- **account:** change or delete one's own account ([`a1b4401`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/a1b44019e608e90b14b532abaab3942db0052960))
- **users:** make an existing account an administrator from the terminal ([`f0adeb1`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/f0adeb15d2a0f7b0d673309286b407840b26af93))
- **http:** read the query of a list ([`2116d81`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/2116d81bb893fc20b764b0e78990524cc5c67fa1))
- **db:** find one page of a collection ([`8aa6d3d`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/8aa6d3d8edd549f75ee9895cef6cb2b4a3b4e2b6))
- **subjects:** list and show subjects ([`b676be9`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/b676be95e64acf97fafa8dfa473a40e732e968f0))
- **subjects:** let administrators add and change subjects ([`a363893`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/a363893e95360619e31da0d1a5b6e33ff56b8892))
- **subjects:** let administrators delete unused subjects ([`ca88d5c`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/ca88d5c6363913e0e0efa62a945ae865689215af))
- **school-years:** list and show school years ([`8c237db`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/8c237dbf4e623cb77ebb9cafb38bef4af1992ba5))
- **school-years:** let administrators add and change school years ([`b09eb0c`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/b09eb0c2ae8c6788c640490e934db6ca7a073444))
- **school-years:** let administrators delete unused school years ([`83de6e0`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/83de6e0b3d5a44390fa233305ceab63a62cde256))
- **users:** list and open the users that the reader may see ([`5b03985`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/5b039852aeb39803014dc85aa89bc67c048e7d13))
- **users:** let administrators change users and their roles ([`55718a9`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/55718a9e8e5bb815c50a6dd55c8e0577a2de8258))
- **users:** list the syllabi of a user ([`668157e`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/668157ecdf5d5a530ed73a5bfae89057d7ab1d2e))
- **docs:** show every address of the API with Swagger ([`9ff0891`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/9ff089101def3fd481e29acf99858afb1fa540a2))

### Changed

- Initial commit ([`862acc9`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/862acc947f4de2a069c4889efe1d3905ee745e60))
- remove the unfinished server and its old Firebase code ([`8e22818`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/8e2281886063c9b3d868217a6ac99fd316c0dde7))
- set up TypeScript, ESLint, Prettier, Vitest and Git hooks ([`5aa1c57`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/5aa1c575fa427fb91371ef21d87813d61825f8ac))
- check responses against the API contract ([`b4b6df6`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/b4b6df6520e5a5d2fc9b0355a432846f6002ef42))
- check pull requests ([`6033fac`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/6033facaf0e52372d31ffb9aa07ca763d163b6db))
- describe the new server and add the project memory ([`29b6ad7`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/29b6ad795b180f1c825bea0d88bd2e9356eaa150))
- describe login, accounts and the first administrator ([`198bcec`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/198bcec3a978a1faa866c76e95d126850650cf04))
- review pull requests and answer mentions with Claude ([`c6f9d5c`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/c6f9d5c64b62f369950f3d0eb946ed5c72c388cb))
- record that merges to master need CI to pass ([`4f0624b`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/4f0624bcde9d4e31aca79865a85553146a96c13e))
- **db:** take locks in one place ([`02f3eba`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/02f3eba0be928e0ac87eab33972b745aadf197a4))
- **db:** share saving a unique value ([`5e48395`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/5e48395a9d938086eb5e307f4a7e40ef59185c40))
- describe subjects, school years and users ([`ef84935`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/ef849358ec90632531589f29d464d19d39643544))
- declare types and interfaces in files of their own ([`e365c96`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/e365c9628dfa668e0adfe8b436e18f544786ac48))
- move utility functions into files of their own ([`29d4e86`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/29d4e86c30a11d6fb8496ea23ab2f606e6635673))
- **testing:** move the helpers of the specs into files of their own ([`6374899`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/6374899a064e014f5c9609e5791651ddcfb08486))
- require files of their own for types and utility functions ([`b584ede`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/b584edebb763564921cdd9f6efcf50293d85c1ae))
- tag every merge into master with a version ([`a1dcc15`](https://github.com/markchesterdanday10/syllabus-admin-api/commit/a1dcc1565dd06b09349f7f4bb8a59634ae33e950))
