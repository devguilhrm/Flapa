import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: [
        'src/features/{checklists,inspecoes}/**/*.{ts,tsx}',
        'src/modules/equipamentos/cadastro/{domain,application,infrastructure,presentation}/**/*.{ts,tsx}',
        'src/services/checklists/modelos.ts',
        'src/services/inspecoes/inspecoes.ts',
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
