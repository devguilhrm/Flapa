import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    // Mantém as verificações DOM e a instrumentação dentro do mesmo limite de recursos do CI.
    maxWorkers: 2,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/modules/**/*.{ts,tsx}', 'src/lib/**/*.ts', 'scripts/architecture-policy.mjs'],
      exclude: [
        '**/tests/**',
        '**/*.test.*',
        'src/modules/*/api/**',
        '**/infrastructure/exemplos.ts',
      ],
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': 'http://127.0.0.1:8000',
    },
  },
})
