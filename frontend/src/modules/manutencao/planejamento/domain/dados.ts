export type Mantenedor = { id: string; nome: string; especialidade: string }

export type OrdemManutencao = {
  id: string
  mantenedorId: string
  equipamento: string
  atividade: string
  inicio: string
  fim: string
  origem: 'exemplo' | 'local'
}

export type FalhaResolvida = {
  data?: string
  equipamento: string
  causa: string
  quantidade: number
}

export type GrupoPareto = { nome: string; quantidade: number; acumulado: number }

export type RegistroConfiabilidade = {
  equipamento: string
  periodo: string
  horasOperacao: number
  horasReparo: number
  falhasResolvidas: number
}

export type IndicadoresConfiabilidade = {
  horasOperacao: number
  horasReparo: number
  falhasResolvidas: number
  mtbf: number | null
  mttr: number | null
  disponibilidade: number | null
}

export type SerieConfiabilidade = IndicadoresConfiabilidade & { periodo: string }
export type MetricaConfiabilidade = 'mtbf' | 'mttr' | 'disponibilidade'
