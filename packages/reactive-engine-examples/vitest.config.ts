import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['todo-app/src/**/*.test.ts'],
  },
})
