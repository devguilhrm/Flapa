import { describe, expect, it } from 'vitest'
import type { ConsultaGestao } from '../domain/filtros'
import { consultarGestaoInspecoes } from '../domain/filtros'
import { inspecoesDemonstrativas } from '../infrastructure/exemplos'
import { naoConformidadesIniciais } from '../../ocorrencias/infrastructure/exemplos'

const base: ConsultaGestao = {
  equipamentos: [
    {
      id: '1',
      frota: 'FL-001',
      fabricante: 'Caterpillar',
      modelo: '320 GC',
      categoria: 'Escavadeira',
      frenteAtual: 'Norte',
      ativo: true,
    },
    {
      id: '2',
      frota: 'FL-002',
      fabricante: 'Volvo',
      modelo: 'EC220D',
      categoria: 'Escavadeira',
      frenteAtual: 'Sul',
      ativo: true,
    },
  ],
  demonstrativas: inspecoesDemonstrativas,
  registrosDoServico: [],
  naoConformidades: naoConformidadesIniciais,
  frente: null,
  termo: '',
  filtro: 'TODAS',
  termoNaoConformidade: '',
  filtroNaoConformidade: 'TODAS',
  termoOcorrencia: '',
  situacaoOcorrencia: 'TODAS',
  equipamentoOcorrencia: 'TODOS',
  criticidadeOcorrencia: 'TODAS',
  dataInicioOcorrencia: '',
  dataFimOcorrencia: '',
}
const consultar = (alteracoes: Partial<ConsultaGestao> = {}) =>
  consultarGestaoInspecoes({ ...base, ...alteracoes }, new Date('2026-12-10T12:00:00-03:00'))

describe('Consultas puras da gestão', () => {
  it('aplica frente antes das contagens e exclui rascunho da população administrativa', () => {
    const resultado = consultar({ frente: 'Norte' })
    expect(resultado.contagens.total).toBe(2)
    expect(resultado.inspecoesVisiveis.map((item) => item.codigo)).toEqual(['INS-024', 'INS-022'])
    expect(consultar().inspecoesVisiveis.some((item) => item.situacao === 'RASCUNHO')).toBe(false)
  })
  it('combina pesquisa por equipamento e situação da inspeção', () => {
    expect(
      consultar({ termo: '  EC220D ', filtro: 'CONCLUIDA' }).inspecoesVisiveis.map(
        (item) => item.codigo,
      ),
    ).toEqual(['INS-021'])
    expect(consultar({ termo: 'EC220D', filtro: 'EM_ANDAMENTO' }).inspecoesVisiveis).toEqual([])
  })
  it('combina equipamento e criticidade da ocorrência', () => {
    expect(
      consultar({
        equipamentoOcorrencia: '1',
        criticidadeOcorrencia: 'CRITICA',
      }).ultimasOcorrencias.map((item) => item.codigo),
    ).toEqual(['NC-024'])
    expect(
      consultar({ equipamentoOcorrencia: '2', criticidadeOcorrencia: 'CRITICA' })
        .ultimasOcorrencias,
    ).toEqual([])
  })
  it('interpreta datas relativas pelo relógio fornecido e inclui os limites do período', () => {
    expect(
      consultar({
        dataInicioOcorrencia: '2026-12-10',
        dataFimOcorrencia: '2026-12-10',
      }).ultimasOcorrencias.map((item) => item.codigo),
    ).toEqual(['NC-024', 'NC-023'])
    expect(
      consultar({
        dataInicioOcorrencia: '2026-12-09',
        dataFimOcorrencia: '2026-12-09',
      }).ultimasOcorrencias.map((item) => item.codigo),
    ).toEqual(['NC-022'])
  })
})
