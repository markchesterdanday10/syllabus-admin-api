// @ts-check
import eslint from '@eslint/js';
import prettier from 'eslint-config-prettier/flat';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

// "Types and utility functions" in CLAUDE.md explains these.
const TYPES_APART = {
  selector: 'TSInterfaceDeclaration, TSTypeAliasDeclaration',
  message: 'Declare types and interfaces in a *.types.ts file.',
};
const UTILITIES_APART = {
  selector:
    'Program > FunctionDeclaration, Program > VariableDeclaration > VariableDeclarator > ArrowFunctionExpression',
  message: 'Declare utility functions in a *.utils.ts file.',
};
const ONLY_FACTORIES = {
  selector:
    'ExportNamedDeclaration > FunctionDeclaration[id.name!=/(Service|Routes|Repository)$/], ExportNamedDeclaration > VariableDeclaration > VariableDeclarator > ArrowFunctionExpression',
  message: 'Only export the function that creates the service, routes or repository.',
};
const ONLY_TYPES = {
  selector: 'FunctionDeclaration, VariableDeclaration, ClassDeclaration',
  message: 'A *.types.ts file only holds types and interfaces.',
};

export default defineConfig([
  globalIgnores(['dist/', 'coverage/', '.data/']),
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      prettier,
    ],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
    },
  },
  {
    files: ['**/*.ts'],
    rules: { 'no-restricted-syntax': ['error', TYPES_APART, UTILITIES_APART] },
  },
  {
    files: ['**/*.service.ts', '**/*.routes.ts', '**/*.repository.ts'],
    rules: { 'no-restricted-syntax': ['error', TYPES_APART, UTILITIES_APART, ONLY_FACTORIES] },
  },
  {
    files: ['**/*.utils.ts'],
    rules: { 'no-restricted-syntax': ['error', TYPES_APART] },
  },
  {
    files: ['**/*.types.ts'],
    rules: { 'no-restricted-syntax': ['error', ONLY_TYPES] },
  },
  {
    // Keeps the rest of the code independent of the database, so another one can be added later.
    files: ['src/**/*.ts'],
    ignores: ['src/db/**', 'src/testing/**', 'src/shared/database.*', 'src/**/*.repository.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          name: 'mongodb',
          message:
            'Only src/db, src/shared/database.* and *.repository.ts files may use the database.',
        },
      ],
    },
  },
]);
