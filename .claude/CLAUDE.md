# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a REST API for syllabus management built with Express 5, TypeScript, MongoDB, and Firebase Admin. It supports Excel file uploads, Firebase Auth integration, and uses TypeDI for dependency injection.

## Commands

- `npm run dev` - Start development server with hot-reload (nodemon)
- `npm run lint` - Check TypeScript files with ESLint
- `npm run lint:fix` - Auto-fix ESLint issues
- `npm run format` - Format code with Prettier
- `npm run format:check` - Check formatting without applying changes
- `npm run type-check` - TypeScript type checking without emitting
- `npm test` - Run all Jest tests
- `npm run test:unit` - Run unit tests only (`tests/unit/`)
- `npm run test:integration` - Run integration tests only (`tests/integration/`)
- `npm run test:watch` - Run tests in watch mode
- `npm run test:coverage` - Generate coverage report

## Git Hooks

- Pre-commit: runs Prettier and ESLint on staged `.ts` files via lint-staged
- Pre-push: runs `type-check` and blocks push on TypeScript errors

## Architecture

The app uses a layered structure with TypeDI managing injectable services.

- `src/index.ts` - Entry point; initializes MongoDB, Firebase, and starts the Express server on port 3000
- `src/rest/index.ts` - Applies global Express middleware (CORS, body parser, session)
- `src/rest/routes/service.router.ts` - Abstract base class all routers extend
- `src/rest/routes/syllabus.router.ts` - Mounts syllabus endpoints under `/api/syllabus`
- `src/services/` - Business logic layer; services are TypeDI-injectable
- `src/mongodb/mongo.client.ts` - TypeDI service wrapping the MongoDB native driver connection
- `src/firebase/firebase.client.ts` - Firebase Admin initialization and connection test
- `src/schemas/` - Mongoose schema definitions
- `src/utils/async.handler.ts` - Wraps async route handlers to forward errors to Express
- `src/utils/logger.utils.ts` - Pino logger; streams to `src/logs/logs.log` and `src/logs/errors.log`
- `src/utils/multer.config.ts` - Multer memory storage config for `.xlsx` uploads (5 MB limit)

## API Endpoints

All routes are prefixed with `/api`.

- `POST /api/syllabus/upload-syllabus` - Upload `.xlsx` file; returns parsed cell data (first 5 rows x 5 columns)
- `GET /api/syllabus/get-all-syllabus` - Fetch all Firebase Auth users (placeholder)
- `POST /api/syllabus/create-user` - Create a Firebase user (hardcoded test data, not finalized)

## Configuration

Configuration is loaded from `config/default.json` using the `config` package. There is no `.env` file convention for structured config; use `config/local.json` (git-ignored) for local overrides.

Required config keys:
- `server.port`
- `mongodb.uri`
- `session.secret` and `session.newSecret`
- `firebase.databaseURL`
- `service.deployEnv` and `service.logger`

Firebase Admin requires a service account key JSON file placed inside `src/service-account-keys/` (this directory is git-ignored).

## TypeScript Setup

- Strict mode is on but `noImplicitAny` is relaxed
- Decorators are enabled (`experimentalDecorators`, `emitDecoratorMetadata`) — required for TypeDI
- Path alias `@/` maps to `src/`
- Target: ES2016, module: CommonJS

## Testing

- Framework: Jest with ts-jest
- Test roots: `src/` and `tests/`
- Unit tests go in `tests/unit/`, integration tests in `tests/integration/`
- Setup file: `tests/setup.ts`
- `@/` alias is available in tests via moduleNameMapper
