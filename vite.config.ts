import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true, // Allows the usage `describe`, `it`, `expect` globally without explicitly importing
    environment: 'node',
    setupFiles: ['./src/tests/setup.ts'],
  },
})
