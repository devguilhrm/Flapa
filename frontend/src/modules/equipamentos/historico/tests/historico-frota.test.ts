import { describe, expect, it } from 'vitest'
import { criarConsultaHistoricoFrota } from '../application/consultar'
import { diasDoMes, eventoNoDia, periodoVisivel, resumirEventos } from '../domain/calendario'
import type { EventoFrota } from '../domain/dados'
import { criarFonteHistoricoFrota } from '../infrastructure/fonte-local'
import type { Equipamento } from '../../cadastro/domain/dados'
import { filtrosVazios } from '../../cadastro/domain/filtros'
import { criarHistorico } from '../../../indicadores/historico/application/consultar'
import type { Evento } from '../../../indicadores/historico/domain/dados'
import { criarObservadorHistoricoEquipamentos } from '../../cadastro/infrastructure/observador-historico'
import { criarCadastroEquipamentos } from '../../cadastro/application/cadastro'

const equipamento: Equipamento = {
  id: '1',
  frota: 'FL-001',
  fabricante: 'Volvo',
  modelo: 'VM',
  categoria: 'Caminhão',
  ativo: true,
}
const evento = (dados: Partial<EventoFrota> = {}): EventoFrota => ({
  id: 'evento',
  tipo: 'adicionado',
  inicio: '2026-12-07T10:00:00-03:00',
  titulo: 'Equipamento adicionado',
  descricao: 'Volvo VM',
  equipamento,
  exemplo: false,
  ...dados,
})

describe('calendário e resumo da frota', () => {
  it('calcula grades mensais e semanas de segunda a domingo sem erros na virada do ano', () => {
    const dias = diasDoMes('2026-12-07')
    expect(dias[0]).toBe('2026-11-30')
    expect(dias.at(-1)).toBe('2027-01-03')
    expect(periodoVisivel('2027-01-01', 'semana')).toEqual({
      inicio: '2026-12-28',
      fim: '2027-01-03',
    })
    expect(periodoVisivel('2028-02-10', 'mes').fim).toBe('2028-02-29')
    expect(periodoVisivel('2026-12-07', 'ano')).toEqual({ inicio: '2026-01-01', fim: '2026-12-31' })
  })

  it('usa limites inclusivos de Brasília e mantém excluídos sem cadastro atual', () => {
    const consultar = criarConsultaHistoricoFrota({
      listar: () => ({
        oficinaDisponivel: false,
        avisos: [],
        eventos: [
          evento({ id: 'antes', inicio: '2026-12-01T02:59:59Z' }),
          evento({ id: 'inicio', inicio: '2026-12-01T03:00:00Z' }),
          evento({ id: 'excluido', tipo: 'excluido', inicio: '2027-01-01T02:59:59Z' }),
          evento({ id: 'fora', inicio: '2027-01-01T03:00:00Z' }),
          evento({ id: 'observado', tipo: 'registro-inicial' }),
        ],
      }),
    })
    const dados = consultar({ ...filtrosVazios, frota: 'FL-001' }, '', {
      inicio: '2026-12-01',
      fim: '2026-12-31',
    })
    expect(dados.eventos.map((item) => item.id)).toEqual(['inicio', 'observado', 'excluido'])
    expect(dados.resumo).toMatchObject({
      adicionados: 1,
      excluidos: 1,
      manutencoes: null,
      diasOficina: null,
    })
    expect(eventoNoDia(dados.eventos[2], '2026-12-31')).toBe(true)
  })

  it('prepara dias de oficina por equipamento sem duplicar períodos sobrepostos', () => {
    const eventos = [
      evento({
        id: 'o1',
        tipo: 'oficina',
        inicio: '2026-12-01T10:00:00-03:00',
        fim: '2026-12-03T10:00:00-03:00',
      }),
      evento({
        id: 'o2',
        tipo: 'oficina',
        inicio: '2026-12-02T10:00:00-03:00',
        fim: '2026-12-04T10:00:00-03:00',
      }),
    ]
    expect(
      resumirEventos(eventos, true, { inicio: '2026-12-01', fim: '2026-12-31' }),
    ).toMatchObject({ manutencoes: 2, diasOficina: 4 })
    expect(
      resumirEventos(eventos, false, { inicio: '2026-12-01', fim: '2026-12-31' }).diasOficina,
    ).toBeNull()
  })

  it('mantém outras fontes quando uma delas falha', () => {
    const fonte = criarFonteHistoricoFrota({
      equipamentos: () => [equipamento],
      historico: () => {
        throw new Error('Histórico inválido')
      },
      inspecoes: () => [],
      agenda: () => [
        {
          id: 'agenda',
          frota: 'FL-001',
          categoria: 'Caminhão',
          equipamento: 'VM',
          inspetor: 'Rafael',
          frente: 'Norte',
          checklist: 'Diário',
          duracaoMinutos: 30,
          programadaPara: '2026-12-07T10:00:00-03:00',
          situacao: 'PENDENTE',
        },
      ],
    })
    expect(fonte.listar(new Date('2026-12-07T12:00:00Z'))).toMatchObject({
      oficinaDisponivel: false,
      avisos: ['Histórico de equipamentos indisponível neste dispositivo.'],
      eventos: [{ tipo: 'agendamento' }],
    })
  })

  it('enriquece observação antiga sem criar alteração artificial', () => {
    let eventos: Evento[] = [
      {
        id: '1',
        entidade: 'equipamento',
        equipamentoId: '1',
        frota: 'FL-001',
        categoria: 'Caminhão',
        frente: 'Sem frente',
        tipo: '',
        descricao: 'Volvo VM',
        situacao: 'ATIVO',
        destino: '/equipamentos',
        quando: '2026-10-01T12:00:00Z',
        inicial: true,
      },
    ]
    const historico = criarHistorico({
      ler: () => eventos,
      salvar: (novos) => {
        eventos = novos
      },
    })
    const observar = criarObservadorHistoricoEquipamentos((itens) =>
      historico.registrar(itens, new Date('2026-12-07T13:00:00Z')),
    )
    observar([equipamento])
    expect(eventos).toHaveLength(1)
    expect(eventos[0].quando).toBe('2026-10-01T12:00:00Z')
    expect(eventos[0].cadastroJson).toContain('FL-001')
  })

  it('registra mudanças de placa e exclusão sem duplicar leituras nem inventar inclusão antiga', () => {
    let eventos: Evento[] = []
    let frota = [equipamento]
    const historico = criarHistorico({
      ler: () => eventos,
      salvar: (novos) => {
        eventos = novos
      },
    })
    const observar = criarObservadorHistoricoEquipamentos((itens) =>
      historico.registrar(itens, new Date('2026-12-07T13:00:00Z')),
    )
    const cadastro = criarCadastroEquipamentos(
      {
        listar: () => frota,
        salvar: (novos) => {
          frota = novos
        },
      },
      observar,
      () => 'novo',
    )
    cadastro.listar()
    cadastro.atualizar('1', { placa: 'ABC1D23' })
    cadastro.listar()
    expect(eventos).toHaveLength(2)
    cadastro.excluir('1')
    const fonte = criarFonteHistoricoFrota({
      equipamentos: () => [],
      historico: () => eventos,
      agenda: () => [],
      inspecoes: () => [],
    })
    const consulta = criarConsultaHistoricoFrota(fonte)(
      { ...filtrosVazios, placa: 'ABC1D23' },
      '',
      { inicio: '2026-12-01', fim: '2026-12-31' },
    )
    expect(consulta.resumo).toMatchObject({ adicionados: 0, alteracoes: 1, excluidos: 1 })
    expect(consulta.eventos.at(-1)?.equipamento.placa).toBe('ABC1D23')
  })
})
