import type { MetricaConfiabilidade } from '../domain/dados'

export const indicadores: {
  chave: MetricaConfiabilidade
  nome: string
  formula: string
  explicacao: string
}[] = [
  {
    chave: 'mtbf',
    nome: 'MTBF',
    formula: 'Horas de operação ÷ falhas resolvidas',
    explicacao:
      'Tempo médio de operação entre falhas. Um valor maior indica mais horas de operação por falha registrada.',
  },
  {
    chave: 'mttr',
    nome: 'MTTR',
    formula: 'Horas de reparo ÷ falhas resolvidas',
    explicacao:
      'Tempo médio gasto no reparo de uma falha. Um valor menor indica reparos mais rápidos nesta amostra.',
  },
  {
    chave: 'disponibilidade',
    nome: 'Disponibilidade',
    formula: 'Operação ÷ (operação + reparo)',
    explicacao:
      'Parcela das horas observadas em que o equipamento esteve em operação. Paradas planejadas não entram nesta amostra.',
  },
]

const formatoMes = new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' })

export function mostrarPeriodo(periodo: string) {
  return `${formatoMes.format(new Date(`${periodo}-01T12:00:00Z`)).replace('.', '')}/${periodo.slice(2, 4)}`
}

export function mostrarMetrica(valor: number | null, metrica: MetricaConfiabilidade) {
  if (valor === null) return '—'
  const numero = valor.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
  return `${numero}${metrica === 'disponibilidade' ? '%' : ' h'}`
}
