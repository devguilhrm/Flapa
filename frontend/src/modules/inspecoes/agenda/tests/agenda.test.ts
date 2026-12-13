import { describe, expect, it } from 'vitest'
import { criarAgendamento } from '../application/agendar'
import { criarConsultaAgenda } from '../application/consultar'
import { diaAgenda, type Agendamento, type FiltroAgenda } from '../domain/dados'
import { intervaloAgenda, resumirAgenda } from '../domain/regras'
import { repositorioAgendaExemplo } from '../infrastructure/repositorio-exemplo'

const filtro: FiltroAgenda = { periodo: 'hoje', data: '', frente: '' }

it('usa o dia de Recife inclusive quando São Paulo estava em horário de verão', () => {
  expect(diaAgenda(new Date('2018-12-01T02:30:00Z'))).toBe('2018-11-30')
})
const base: Agendamento = {
  id: '1',
  frota: 'EXC-042',
  categoria: 'Escavadeira',
  equipamento: 'Caterpillar 320',
  inspetor: 'Ana Souza',
  frente: 'Norte',
  checklist: 'Inspeção operacional',
  duracaoMinutos: 30,
  programadaPara: '2026-12-31T10:00:00-03:00',
  situacao: 'PENDENTE',
}

describe('Agenda de inspeções', () => {
  it('valida compatibilidade e bloqueia sobreposição sem gravar um segundo agendamento', () => {
    const itens: Agendamento[] = []
    const agendar = criarAgendamento(
      {
        listar: () => itens,
        adicionar: (item) => {
          itens.push(item)
        },
        substituir: (item) => {
          const indice = itens.findIndex((atual) => atual.id === item.id)
          itens[indice] = item
        },
        remover: (id) => {
          const indice = itens.findIndex((item) => item.id === id)
          if (indice >= 0) itens.splice(indice, 1)
        },
      },
      () => 'local-1',
    )
    const equipamento = {
      id: '1',
      frota: 'FL-001',
      categoria: 'Escavadeira',
      fabricante: 'Caterpillar',
      modelo: '320',
      ativo: true,
    }
    const modelo = { id: 'm', nome: 'Operacional', categoria: 'Escavadeira', status: 'PUBLICADO' }
    const agora = new Date('2026-11-26T12:00:00-03:00')
    const pedido = {
      equipamentoId: '1',
      modeloId: 'm',
      inspetor: 'Ana Souza',
      data: '2026-11-27',
      hora: '10:00',
      duracao: 45,
    }
    expect(() =>
      agendar(pedido, [equipamento], [{ ...modelo, categoria: 'Caminhão' }], agora),
    ).toThrow('categoria')
    expect(() =>
      agendar({ ...pedido, data: '2026-02-30' }, [equipamento], [modelo], agora),
    ).toThrow('válidos')
    expect(agendar(pedido, [equipamento], [modelo], agora).programadaPara).toBe(
      '2026-11-27T10:00:00-03:00',
    )
    expect(() => agendar({ ...pedido, hora: '10:30' }, [equipamento], [modelo], agora)).toThrow(
      'Já existe',
    )
    expect(itens).toHaveLength(1)
  })
  it('usa calendário de São Paulo, semana de segunda a domingo e mês calendário na virada do ano', () => {
    const agora = new Date('2027-01-01T02:00:00Z')
    expect(intervaloAgenda(filtro, agora)).toEqual({ inicio: '2026-12-31', fim: '2026-12-31' })
    expect(intervaloAgenda({ ...filtro, periodo: 'semana' }, agora)).toEqual({
      inicio: '2026-12-28',
      fim: '2027-01-03',
    })
    expect(intervaloAgenda({ ...filtro, periodo: 'mes' }, agora)).toEqual({
      inicio: '2026-12-01',
      fim: '2026-12-31',
    })
    expect(intervaloAgenda({ ...filtro, periodo: 'data', data: '2028-02-29' }, agora).inicio).toBe(
      '2028-02-29',
    )
    expect(() =>
      intervaloAgenda({ ...filtro, periodo: 'data', data: '2027-02-29' }, agora),
    ).toThrow('data válida')
    expect(() => intervaloAgenda({ ...filtro, periodo: 'data', data: '' }, agora)).toThrow(
      'data válida',
    )
  })

  it('filtra os limites inclusivos, ordena horários e mantém contagens e gráfico coerentes', () => {
    const itens: Agendamento[] = [
      base,
      { ...base, id: '2', situacao: 'ATENDIDA', programadaPara: '2026-12-31T07:00:00-03:00' },
      { ...base, id: '3', frente: 'Sul', situacao: 'CANCELADA' },
      { ...base, id: '4', programadaPara: '2027-01-01T00:00:00-03:00' },
    ]
    const resumo = resumirAgenda(itens, filtro, new Date('2027-01-01T02:00:00Z'))
    expect(resumo.registros.map((i) => i.id)).toEqual(['2', '1', '3'])
    expect([resumo.total, resumo.previstas, resumo.realizadas, resumo.canceladas]).toEqual([
      3, 1, 1, 1,
    ])
    expect(resumo.serie.reduce((s, d) => s + d.quantidade, 0)).toBe(resumo.total)
    expect(
      resumirAgenda(itens, { ...filtro, frente: 'Norte' }, new Date('2027-01-01T02:00:00Z')).total,
    ).toBe(2)
  })

  it('consulta o JSON pela dependência e oferece agenda do dia e períodos diferentes', () => {
    const consultar = criarConsultaAgenda(repositorioAgendaExemplo)
    const agora = new Date('2026-11-26T12:00:00-03:00')
    const hoje = consultar(filtro, agora)
    const semana = consultar({ ...filtro, periodo: 'semana' }, agora)
    const mes = consultar({ ...filtro, periodo: 'mes' }, agora)
    expect(hoje.total).toBeGreaterThan(0)
    expect(semana.total).toBeGreaterThan(hoje.total)
    expect(mes.total).toBeGreaterThan(semana.total)
    expect(mes.serie.reduce((s, d) => s + d.quantidade, 0)).toBe(mes.total)
    expect(consultar({ ...filtro, periodo: 'data', data: '2040-01-01' }, agora).total).toBe(0)
  })
})
