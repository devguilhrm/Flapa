export type PeriodoAgenda = 'hoje' | 'semana' | 'mes' | 'data'
export type AlteracaoAgenda<T> = { registro: T; desfazer: () => void }
export type Agendamento = {
  id: string
  frota: string
  categoria: string
  equipamento: string
  inspetor: string
  frente: string
  checklist: string
  duracaoMinutos: number
  programadaPara: string
  situacao: 'PENDENTE' | 'ATENDIDA' | 'CANCELADA'
  equipamentoId?: string
  placa?: string | null
  operador?: string | null
  exemplo?: boolean
}
export type FiltroAgenda = { periodo: PeriodoAgenda; data: string; frente: string }
export interface RepositorioAgenda {
  listar(agora: Date): Agendamento[]
}
export interface RepositorioAgendaLocal extends RepositorioAgenda {
  adicionar(item: Agendamento): void
  substituir(item: Agendamento): void
  remover(id: string): void
}
export interface RepositorioAlteracoesExemplo {
  obter(id: string): Agendamento | null | undefined
  definir(id: string, item: Agendamento | null | undefined): void
}
export type EquipamentoAgenda = {
  id: string
  frota: string
  categoria: string
  fabricante: string
  modelo: string
  placa?: string | null
  frenteAtual?: string | null
  ativo: boolean
}
export type ModeloAgenda = { id: string; nome: string; categoria: string; status: string }
export const diaAgenda = (data: Date) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(data)
