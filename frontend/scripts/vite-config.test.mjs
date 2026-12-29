// @vitest-environment node
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import config from '../vite.config'

it('resolve o setup dos testes a partir do frontend, independentemente do diretório de execução', () => {
  expect(config({ mode: 'test', command: 'serve' }).test.setupFiles).toBe(
    fileURLToPath(new URL('../src/test/setup.ts', import.meta.url)),
  )
})
