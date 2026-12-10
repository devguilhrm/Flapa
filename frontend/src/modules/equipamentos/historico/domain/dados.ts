import type { Equipamento } from '../../cadastro/domain/dados'

export type TipoEventoFrota =
  | 'adicionado'
  | 'alterado'
  | 'excluido'
  | 'inspecao'
  | 'agendamento'
  | 'oficina'
  | 'registro-inicial'
export type EventoFrota = {
  id: string
  tipo: TipoEventoFrota
  inicio: string
  fim?: string
  titulo: string
  descricao: string
  equipamento: Equipamento
  exemplo: boolean
}
export type DadosHistoricoFrota = {
  eventos: EventoFrota[]
  avisos: string[]
  oficinaDisponivel: boolean
}
export interface FonteHistoricoFrota {
  listar(agora: Date): DadosHistoricoFrota
}
export type VisualizacaoCalendario = 'mes' | 'semana' | 'ano'
export type PeriodoCalendario = { inicio: string; fim: string }
