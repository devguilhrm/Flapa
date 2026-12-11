import { describe, expect, it } from 'vitest'
import { criarConsultaConclusoes } from '../application/consultar'
import { criarPreferenciaPeriodoConclusoes } from '../application/periodo'
import type { AgendamentoConclusoes, RegistroConclusoes } from '../domain/dados'
import { periodoConclusoesAtual } from '../domain/periodo'
import { intervaloProfundo } from '../domain/periodoProfundo'
import {
  agruparConclusoes,
  analisarConclusoes,
  correcoesNc,
  equipamentosComMaisNc,
} from '../domain/regras'
import { repositorioPeriodoConclusoesSessao } from '../infrastructure/repositorio-sessao'

const agora = new Date('2026-11-30T12:00:00-03:00')
const serie = [
  { dia: '2026-11-29', rotulo: '29/11', valor: 1 },
  { dia: '2026-11-30', rotulo: '30/11', valor: 1 },
]
const registros: RegistroConclusoes[] = [
  {
    codigo: 'INS-A',
    frota: 'FL-1',
    categoria: 'Escavadeira',
    responsavel: 'Ana',
    frente: 'Norte',
    situacao: 'CONCLUIDA',
    inicio: new Date('2026-11-29T08:00:00-03:00'),
    conclusao: new Date('2026-11-29T08:30:00-03:00'),
    respostasConcluidas: { nc: 2 },
  },
  {
    codigo: 'INS-B',
    frota: 'FL-2',
    responsavel: 'Bia',
    frente: 'Norte',
    situacao: 'CONCLUIDA',
    resultado: 'REPROVADA',
    conclusao: new Date('2026-11-30T10:00:00-03:00'),
    respostasConcluidas: { nc: 0 },
  },
  {
    codigo: 'INS-C',
    frota: 'FL-3',
    responsavel: 'Caio',
    frente: 'Norte',
    situacao: 'EM_ANDAMENTO',
    inicio: new Date('2026-11-30T09:00:00-03:00'),
    respostasConcluidas: { nc: 0 },
  },
  {
    codigo: 'INS-D',
    frota: 'FL-4',
    responsavel: 'Duda',
    frente: 'Norte',
    situacao: 'RASCUNHO',
    inicio: new Date('2026-11-30T08:00:00-03:00'),
    respostasConcluidas: { nc: 0 },
  },
]
const agendamentos: AgendamentoConclusoes[] = [
  {
    programadaPara: '2026-11-29T09:00:00-03:00',
    situacao: 'PENDENTE',
    frente: 'Norte',
    frota: 'FL-5',
    inspetor: 'Eva',
  },
  {
    programadaPara: '2026-11-30T08:00:00-03:00',
    situacao: 'PENDENTE',
    frente: 'Norte',
    frota: 'FL-3',
    inspetor: 'Caio',
  },
  {
    programadaPara: '2026-11-30T18:00:00-03:00',
    situacao: 'PENDENTE',
    frente: 'Norte',
    frota: 'FL-6',
    inspetor: 'Fábio',
  },
  {
    programadaPara: '2026-11-29T07:00:00-03:00',
    situacao: 'CANCELADA',
    frente: 'Norte',
    frota: 'FL-7',
    inspetor: 'Gabi',
  },
  {
    programadaPara: '2026-11-29T07:00:00-03:00',
    situacao: 'PENDENTE',
    frente: 'Sul',
    frota: 'FL-8',
    inspetor: 'Hugo',
  },
]

describe('Análise administrativa de conclusões', () => {
  it('ordena aparelhos por NC no período e exclui rascunhos e outras frentes', () => {
    const ranking = equipamentosComMaisNc(
      registros,
      [
        { inspecaoCodigo: 'INS-A', situacao: 'NOVA' },
        { inspecaoCodigo: 'INS-A', situacao: 'EM_TRATAMENTO' },
        { inspecaoCodigo: 'INS-B', situacao: 'NOVA' },
      ],
      'Norte',
      '2026-11-29',
      '2026-11-30',
    )
    expect(ranking).toEqual([
      {
        frota: 'FL-1',
        categoria: 'Escavadeira',
        inspecoes: 1,
        nc: 2,
        ultimaConclusao: '2026-11-29',
      },
      { frota: 'FL-2', inspecoes: 1, nc: 1, ultimaConclusao: '2026-11-30' },
    ])
    expect(equipamentosComMaisNc(registros, [], 'Norte', '2026-11-30', '2026-11-30')).toEqual([])
    expect(intervaloProfundo('bimestre', agora)).toEqual({
      inicio: '2026-11-01',
      fim: '2026-11-30',
    })
    expect(intervaloProfundo('trimestre', agora)).toEqual({
      inicio: '2026-10-01',
      fim: '2026-11-30',
    })
    expect(intervaloProfundo('semestre', agora)).toEqual({
      inicio: '2026-07-01',
      fim: '2026-11-30',
    })
  })
  it('calcula a parcela sanada pelo estado resolvida no mesmo período e tipo', () => {
    const casos = [
      { inspecaoCodigo: 'INS-A', situacao: 'RESOLVIDA' },
      { inspecaoCodigo: 'INS-A', situacao: 'EM_TRATAMENTO' },
      { inspecaoCodigo: 'INS-B', situacao: 'RESOLVIDA' },
    ]
    expect(correcoesNc(registros, casos, 'Norte', '2026-11-29', '2026-11-30', '')).toEqual({
      total: 3,
      sanadas: 2,
      semResolucao: 1,
      percentual: 67,
    })
    expect(
      correcoesNc(registros, casos, 'Norte', '2026-11-29', '2026-11-30', 'Escavadeira'),
    ).toEqual({ total: 2, sanadas: 1, semResolucao: 1, percentual: 50 })
    expect(
      correcoesNc(registros, casos, 'Norte', '2026-11-30', '2026-11-30', 'Escavadeira').total,
    ).toBe(0)
  })
  it('mantém o período do gráfico somente na sessão e calcula mês e 90 dias', () => {
    sessionStorage.clear()
    const periodo = criarPreferenciaPeriodoConclusoes(repositorioPeriodoConclusoesSessao)
    periodo.salvar({ tipo: '90' })
    expect(periodo.carregar()).toEqual({ tipo: '90' })
    expect(periodoConclusoesAtual(periodo.carregar(), agora)).toEqual({
      inicio: '2026-09-02',
      fim: '2026-11-30',
    })
    expect(periodoConclusoesAtual({ tipo: 'mes' }, agora)).toEqual({
      inicio: '2026-11-01',
      fim: '2026-11-30',
    })
    sessionStorage.clear()
  })
  it('relaciona agenda vencida, conclusões com NC e taxa de tratamento por dia', () => {
    const analise = analisarConclusoes(
      serie,
      registros,
      [
        { inspecaoCodigo: 'INS-A', situacao: 'EM_TRATAMENTO' },
        { inspecaoCodigo: 'INS-A', situacao: 'ATRIBUIDA' },
        { inspecaoCodigo: 'INS-B', situacao: 'NOVA' },
      ],
      agendamentos,
      'Norte',
      agora,
    )
    expect(analise.pontos.map((item) => item.naoExecutadas)).toEqual([1, 0])
    expect(analise.pontos.map((item) => item.comNc)).toEqual([1, 1])
    expect(analise.pontos[0].executores).toEqual([{ nome: 'Ana', quantidade: 1 }])
    expect(analise.pontos.map((item) => item.taxaAnalise)).toEqual([50, 0])
    expect(analise.totais).toMatchObject({
      concluidas: 2,
      naoExecutadas: 1,
      comNc: 2,
      ncIdentificadas: 3,
      ncAnalisadas: 1,
      taxaAnalise: 33,
    })
  })

  it('preserva conclusões e NC se a agenda falha e não inventa taxa sem NC', () => {
    const consulta = criarConsultaConclusoes({
      listar: () => {
        throw new Error('Agenda indisponível')
      },
    })
    const analise = consulta(serie, registros, [], 'Norte', agora)
    expect(analise.agendaIndisponivel).toBe(true)
    expect(analise.totais.naoExecutadas).toBeNull()
    expect(analise.totais.comNc).toBe(2)
    expect(analisarConclusoes(serie, [], [], [], '', agora).totais.taxaAnalise).toBeNull()
  })

  it('agrupa 30 dias em cinco faixas e conserva taxas ponderadas', () => {
    const dias = Array.from({ length: 30 }, (_, indice) => ({
      dia: `2026-11-${String(indice + 1).padStart(2, '0')}`,
      rotulo: `${String(indice + 1).padStart(2, '0')}/11`,
      valor: 1,
      naoExecutadas: 0,
      comNc: 1,
      ncIdentificadas: 2,
      ncAnalisadas: indice % 2,
      taxaAnalise: indice % 2 ? 50 : 0,
    }))
    const grupos = agruparConclusoes(dias)
    expect(grupos).toHaveLength(5)
    expect(grupos.reduce((total, item) => total + item.valor, 0)).toBe(30)
    expect(grupos[0]).toMatchObject({
      intervalo: '01/11 a 07/11',
      ncIdentificadas: 14,
      ncAnalisadas: 3,
      taxaAnalise: 21,
    })
  })
})
