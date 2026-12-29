import { defineConfig } from 'vitest/config'
import config from './vite.config'
import { fileURLToPath } from 'node:url'
export default defineConfig({ ...config, root: fileURLToPath(new URL('.', import.meta.url)), test: { ...config.test, setupFiles: [fileURLToPath(new URL('./src/test/setup.ts', import.meta.url))] } })
