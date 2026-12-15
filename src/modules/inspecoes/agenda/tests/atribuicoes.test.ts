import { describe, expect, it } from 'vitest'
import { criarConsultaAtribuicoesHoje } from '../application/consultar-atribuicoes'
import type { Agendamento } from '../domain/dados'

const agora = new Date('2026-12-02T12:00:00-03:00')
function tarefa(id: string, mudancas: Partial<Agendamento> = {}): Agendamento {
  return {
    id,
    frota: id,
    categoria: 'Escavadeira',
    equipamento: 'Modelo 320',
    inspetor: 'Técnico FLAPA',
    frente: 'Mina Norte',
    checklist: 'Operacional',
    duracaoMinutos: 30,
    programadaPara: '2026-12-02T09:00:00-03:00',
    situacao: 'PENDENTE',
    ...mudancas,
  }
}

describe('atribuições do técnico', () => {
  it('retorna somente as tarefas pendentes do dia e ordena pelo horário', () => {
    const itens = [
      tarefa('tarde', { programadaPara: '2026-12-02T15:00:00-03:00' }),
      tarefa('cedo', { inspetor: ' técnico  flapa ' }),
      tarefa('outro', { inspetor: 'Outra pessoa' }),
      tarefa('ontem', { programadaPara: '2026-12-01T15:00:00-03:00' }),
      tarefa('cancelado', { situacao: 'CANCELADA' }),
      tarefa('atendido', { situacao: 'ATENDIDA' }),
    ]
    const consultar = criarConsultaAtribuicoesHoje({ listar: () => itens })
    expect(consultar('Técnico FLAPA', agora).map((item) => item.id)).toEqual(['cedo', 'tarde'])
  })
})
