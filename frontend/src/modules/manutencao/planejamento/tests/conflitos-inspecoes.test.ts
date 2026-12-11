import { describe, expect, it } from 'vitest'
import { validarConflitoInspecoes } from '../domain/conflitos-inspecoes'
import type { Agendamento } from '../../../inspecoes/api/domain'

const mantenedores = [{ id: 'pessoa-1', nome: 'Ana', especialidade: 'Inspeção' }]
const ordem = { mantenedorId: 'pessoa-1', inicio: '2026-12-10T10:00', fim: '2026-12-10T11:00' }
const inspecao: Agendamento = {
  id: 'agenda-1',
  frota: 'FL-001',
  categoria: 'Escavadeira',
  equipamento: 'Modelo 320',
  inspetor: '  ANA ',
  frente: 'Norte',
  checklist: 'Operacional',
  duracaoMinutos: 30,
  programadaPara: '2026-12-10T10:15:00-03:00',
  situacao: 'PENDENTE',
}

describe('Conflito entre ordem e inspeção', () => {
  it('rejeita a sobreposição para o mesmo responsável', () => {
    expect(() => validarConflitoInspecoes(ordem, mantenedores, [inspecao])).toThrow(
      'Este mantenedor já possui uma inspeção nesse intervalo.',
    )
  })
  it('aceita horários contíguos e outro responsável', () => {
    expect(() =>
      validarConflitoInspecoes(ordem, mantenedores, [
        { ...inspecao, programadaPara: '2026-12-10T11:00:00-03:00' },
      ]),
    ).not.toThrow()
    expect(() =>
      validarConflitoInspecoes(ordem, mantenedores, [{ ...inspecao, inspetor: 'Bruno' }]),
    ).not.toThrow()
  })
})
