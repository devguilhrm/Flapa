import { beforeEach, describe, expect, it } from 'vitest'
import { criarHistorico } from '../application/consultar'
import { repositorioHistoricoLocal } from '../infrastructure/repositorio-local'
import type { Observacao } from '../domain/dados'
import { servicoEquipamentos } from '../../../../services/equipamentos/cadastro'
import { ocorrenciasService } from '../../../../services/inspecoes/ocorrencias'
import { carregarExemplosHistorico } from '../infrastructure/dados-exemplo'
import { consultarEventos } from '../domain/regras'
import { carregarInspecoesExemplo } from '../infrastructure/inspecoes-exemplo'
import { calcularHome } from '../../../../features/home/homeDados'

const observacao: Observacao = {
  id: 'nc-1',
  entidade: 'nc',
  equipamentoId: '1',
  frota: 'FL-001',
  categoria: 'Escavadeira',
  frente: 'Norte',
  tipo: 'Vazamento',
  descricao: 'Mangueira',
  situacao: 'NOVA',
  destino: '/inspecoes',
}
const filtro = {
  inicio: '2026-11-01',
  fim: '2026-11-30',
  frente: '',
  equipamentoId: '',
  categoria: '',
  tipo: '',
}
beforeEach(() => localStorage.clear())

describe('Histórico operacional local', () => {
  it('mantém a distribuição e as conclusões diárias coerentes com o JSON e o período', () => {
    const agora = new Date('2026-11-26T15:00:00-03:00')
    const dados = { registros: carregarInspecoesExemplo(agora), equipamentos: [], ocorrencias: [] }
    expect(dados.registros).toHaveLength(90)
    const semana = calcularHome(dados, '', 7, agora)
    expect(semana.periodo.length).toBeGreaterThanOrEqual(30)
    expect(semana.concluidas.length).toBeGreaterThanOrEqual(30)
    expect(semana.serie.reduce((s, d) => s + d.valor, 0)).toBe(semana.concluidas.length)
    expect(semana.serie.every((d) => d.valor > 0)).toBe(true)
    expect(calcularHome(dados, '', 30, agora).periodo.length).toBeGreaterThan(semana.periodo.length)
    expect(calcularHome(dados, 'Sem frente', 7, agora).periodo).toHaveLength(0)
  })
  it('oferece pelo menos 30 exemplos por análise sem gravá-los no histórico', () => {
    const exemplos = carregarExemplosHistorico(new Date('2026-11-26T15:00:00-03:00'))
    const resumo = consultarEventos(exemplos, {
      ...filtro,
      inicio: '2026-11-20',
      fim: '2026-11-26',
    })
    expect(resumo.equipamentosNc.length).toBeGreaterThanOrEqual(30)
    expect(resumo.inativos).toHaveLength(30)
    expect(resumo.sanadas).toHaveLength(30)
    expect(exemplos.every((e) => e.inspetor && e.equipamento && e.responsavel && e.exemplo)).toBe(
      true,
    )
    expect(localStorage.getItem('flapa-historico-operacional-v1')).toBeNull()
  })
  it('preserva resolução e reabertura após recriar o caso de uso, sem duplicar observações', () => {
    const historico = criarHistorico(repositorioHistoricoLocal)
    historico.registrar(
      [observacao, { ...observacao, id: 'nc-2' }],
      new Date('2026-11-02T12:00:00-03:00'),
    )
    historico.registrar([observacao], new Date('2026-11-03T12:00:00-03:00'))
    historico.registrar(
      [{ ...observacao, situacao: 'RESOLVIDA' }],
      new Date('2026-11-10T23:50:00-03:00'),
    )
    historico.registrar(
      [{ ...observacao, situacao: 'EM_TRATAMENTO' }],
      new Date('2026-11-11T12:00:00-03:00'),
    )
    const recarregado = criarHistorico(repositorioHistoricoLocal)
    expect(recarregado.listar()).toHaveLength(4)
    expect(recarregado.consultar(filtro).equipamentosNc).toHaveLength(1)
    expect(recarregado.consultar(filtro).pendentes).toHaveLength(2)
    expect(
      recarregado.consultar({ ...filtro, inicio: '2026-11-10', fim: '2026-11-10' }).sanadas,
    ).toHaveLength(1)
    expect(recarregado.consultar({ ...filtro, inicio: '2026-11-11' }).sanadas).toHaveLength(0)
    expect(recarregado.consultar({ ...filtro, tipo: 'Iluminação' }).pendentes).toHaveLength(0)
    expect(recarregado.consultar({ ...filtro, frente: 'Sul' }).equipamentosNc).toHaveLength(0)
    expect(() => recarregado.consultar({ ...filtro, fim: '2026-10-01' })).toThrow(
      'intervalo válido',
    )
  })

  it('não inventa histórico antes da observação e encerra inatividade na reativação', () => {
    const historico = criarHistorico(repositorioHistoricoLocal)
    const equipamento = {
      ...observacao,
      entidade: 'equipamento' as const,
      situacao: 'INATIVO',
      tipo: '',
    }
    historico.registrar([equipamento], new Date('2026-11-05T12:00:00-03:00'))
    historico.registrar(
      [{ ...equipamento, situacao: 'ATIVO' }],
      new Date('2026-11-09T12:00:00-03:00'),
    )
    expect(historico.consultar({ ...filtro, fim: '2026-11-04' }).inativos).toHaveLength(0)
    expect(
      historico.consultar({ ...filtro, fim: '2026-11-06', tipo: 'Vazamento' }).inativos,
    ).toHaveLength(1)
    expect(historico.consultar({ ...filtro, inicio: '2026-11-10' }).inativos).toHaveLength(0)
  })

  it('captura transições dos serviços e mantém o cadastro local', () => {
    servicoEquipamentos.alterarSituacao('1', false)
    expect(servicoEquipamentos.listar().find((e) => e.id === '1')?.ativo).toBe(false)
    expect(
      JSON.parse(localStorage.getItem('flapa-equipamentos-v1')!).find(
        (e: { id: string }) => e.id === '1',
      ).ativo,
    ).toBe(false)
    const itens = ocorrenciasService.listar()
    ocorrenciasService.salvar(
      itens.map((e) => (e.id === 'nc-001' ? { ...e, situacao: 'RESOLVIDA' } : e)),
    )
    const eventos = criarHistorico(repositorioHistoricoLocal).listar()
    expect(eventos.filter((e) => e.id === 'nc-001').map((e) => e.situacao)).toEqual([
      'EM_TRATAMENTO',
      'RESOLVIDA',
    ])
  })
})
