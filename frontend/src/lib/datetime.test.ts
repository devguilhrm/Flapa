import { expect, it } from 'vitest'
import { instanteNoFuso } from './datetime'

it('interpreta meia-noite de Recife independente do fuso do navegador', () => {
  expect(instanteNoFuso('2026-12-31T00:00')).toBe('2026-12-31T03:00:00.000Z')
  expect(instanteNoFuso('2026-12-31T23:59')).toBe('2027-01-01T02:59:00.000Z')
})
it('recusa dia inexistente em vez de normalizar silenciosamente para outro mês', () => {
  expect(() => instanteNoFuso('2026-02-30T12:00')).toThrow('data e horário válidos')
})
