import { describe, expect, it } from 'vitest'
import { consolidarHome } from '../application/consolidar'
import type { FonteHome } from '../domain/contratos'

function fonteVazia(): FonteHome {
  return {
    equipamentos: () => [],
    modelos: () => [],
    demonstrativas: () => [],
    idsExemplo: () => new Set(),
    inspecoes: () => [],
    ocorrencias: () => [],
    rascunhoInspecao: () => null,
    rascunhoChecklist: () => null,
    campo: () => null,
    definicaoCampo: () => ({ grupos: [], equipamentos: [] }),
  }
}

describe('Consolidação por contratos de fonte', () => {
  it('retorna população vazia sem consultar armazenamento do navegador', () => {
    expect(consolidarHome(fonteVazia(), new Date('2026-12-10T12:00:00-03:00'))).toEqual({
      registros: [],
      equipamentos: [],
      ocorrencias: [],
    })
  })
  it('conserva uma identidade por inspeção quando a fonte repete o registro', () => {
    const fonte = fonteVazia()
    const item = {
      id: 'inspecao-1',
      codigo: 'INS-1',
      equipamento_id: 'eq-1',
      titulo: 'Operacional',
      responsavel: 'Ana',
      iniciadaEm: 'Hoje, 08:00',
      situacao: 'EM_ANDAMENTO' as const,
      progresso: 50,
    }
    fonte.demonstrativas = () => [item, item]
    const resultado = consolidarHome(fonte, new Date('2026-12-10T12:00:00-03:00'))
    expect(resultado.registros).toHaveLength(1)
    expect(resultado.registros[0]).toMatchObject({ id: 'inspecao-1', exemplo: true, progresso: 50 })
  })
})
