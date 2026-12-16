export type PeriodoAgenda = 'hoje' | 'semana' | 'mes' | 'data'

export type ResponsavelAgenda = {
  id: string
  nome: string
}

export type ExecucaoProgramada = {
  ordemId: string
  revisaoId: string
  checklistVersionId: string
}

export type NovaProgramacao = {
  id: string
  equipamentoId: string
  responsavelId: string
  checklistVersionId: string
  inicio: string
  fim: string
  operador: string
  nonconformityId?: string
}

export type AlteracaoAgenda<T> = { registro: T; desfazer: () => void }
export type Reprogramacao = Omit<
  NovaProgramacao,
  'id' | 'nonconformityId' | 'checklistVersionId'
> & {
  checklistVersionId: string | null
  motivo: string
}

export type Agendamento = {
  central?: {
    versao: number
    responsavelId: string
    checklistVersionId: string | null
    ordemId: string | null
    documentoId?: string | null
    naoConformidadeId?: string | null
    pedidoCancelamento: {
      id: string
      state: string
      reason: string
      decisionReason: string | null
    } | null
  }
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
  qrToken?: string | null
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
  categoriaId?: string
  fabricanteId?: string
  modeloId?: string
  categoria: string
  fabricante: string
  modelo: string
  qrToken?: string | null
  placa?: string | null
  frenteAtual?: string | null
  ativo: boolean
}
export type ModeloAgenda = { id: string; nome: string; categoria: string; status: string }
export const diaAgenda = (data: Date) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Recife' }).format(data)
