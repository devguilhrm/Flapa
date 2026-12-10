import { describe, expect, it } from 'vitest'
import { criarConsultaPanorama } from '../application/consultar'
import { montarPanorama } from '../domain/regras'
import type { InspecaoPanorama } from '../domain/dados'

const base: InspecaoPanorama = {
  id: '1',
  codigo: 'INS-001',
  frota: 'FL-001',
  responsavel: 'Ana Souza',
  frente: 'Norte',
  situacao: 'EM_ANDAMENTO',
  inicio: new Date('2026-11-27T12:00:00-03:00'),
}

describe('Panorama administrativo', () => {
  it('mostra agendamento local, execução e conclusão sem expor rascunhos', () => {
    const avisos = montarPanorama(
      [
        base,
        { ...base, id: '2', situacao: 'RASCUNHO' },
        {
          ...base,
          id: '3',
          codigo: 'INS-003',
          situacao: 'CONCLUIDA',
          conclusao: new Date('2026-11-27T13:00:00-03:00'),
          exemplo: true,
        },
        { ...base, id: '4', codigo: 'INS-004', situacao: 'AGUARDANDO_VALIDACAO' },
      ],
      [
        {
          id: 'a',
          frota: 'FL-002',
          inspetor: 'João Lima',
          frente: 'Norte',
          programadaPara: '2026-11-28T10:00:00-03:00',
          situacao: 'PENDENTE',
        },
      ],
      'Norte',
    )
    expect(avisos.map((item) => item.tipo)).toEqual([
      'AGENDADA',
      'FINALIZADA',
      'EM_EXECUCAO',
      'FINALIZADA',
    ])
    expect(avisos.some((item) => item.id === 'inspecao-2')).toBe(false)
    expect(avisos.find((item) => item.id === 'inspecao-3')?.exemplo).toBe(true)
    expect(avisos.find((item) => item.id === 'inspecao-4')?.validacaoPendente).toBe(true)
    expect(montarPanorama([base], [], 'Sul')).toEqual([])
  })

  it('preserva inspeções conhecidas e informa falha da agenda local', () => {
    const consultar = criarConsultaPanorama({
      listar: () => {
        throw new Error('falha')
      },
    })
    expect(consultar([base], 'Norte')).toMatchObject({
      avisos: [{ id: 'inspecao-1' }],
      erro: expect.stringContaining('agendamentos'),
    })
    expect(criarConsultaPanorama({ listar: () => [] })([], '').avisos).toEqual([])
  })
})
