import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import { offlineShell } from './scripts/offline-shell.mjs'

export default defineConfig(({ mode }) => ({
  plugins: [react(), offlineShell()],
  test: {
    // Mantém as verificações DOM e a instrumentação dentro do mesmo limite de recursos do CI.
    maxWorkers: 2,
    environment: 'jsdom',
    setupFiles: fileURLToPath(new URL('./src/test/setup.ts', import.meta.url)),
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
      '/api': {
        target: loadEnv(mode, '.', '').API_PROXY_TARGET || 'http://127.0.0.1:8080',
        // O navegador usa a origem do Vite. Preservar Host evita que o Spring
        // trate essa chamada de mesma origem como uma gravação CORS externa.
        changeOrigin: false,
      },
    },
  },
}))
