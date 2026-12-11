import { describe, expect, it } from 'vitest'
import type { Agendamento } from '../../../inspecoes/agenda/domain/dados'
import { criarAgendaEquipe } from '../application/agenda-equipe'

describe('reagendamento de inspeções na equipe', () => {
  it('impede mover uma realizada e grava somente o horário de uma pendente', () => {
    let item: Agendamento = {
      id: 'agenda-1',
      frota: 'EQ-1',
      equipamento: 'EQ-1',
      categoria: 'Teste',
      inspetor: 'Ana',
      frente: 'Norte',
      checklist: 'Inspeção',
      duracaoMinutos: 45,
      programadaPara: '2026-12-03T08:00:00-03:00',
      situacao: 'ATENDIDA',
    }
    const agenda = criarAgendaEquipe(
      () => [item],
      (alterada) => {
        item = alterada
      },
    )
    expect(() => agenda.reprogramar(item.id, '2026-12-04T10:00')).toThrow(/pendentes/)
    item = { ...item, situacao: 'PENDENTE' }
    agenda.reprogramar(item.id, '2026-12-04T10:00')
    expect(item).toMatchObject({
      programadaPara: '2026-12-04T10:00:00-03:00',
      duracaoMinutos: 45,
      situacao: 'PENDENTE',
    })
  })
})
