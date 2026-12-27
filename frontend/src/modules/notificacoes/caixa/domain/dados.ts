export type Aviso = {
  id: string
  inspecaoId: string | null
  programacaoId: string | null
  ncId: string | null
  revisaoId: string | null
  tipo: string
  motivo: string | null
  criticidade: 'INFO' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  recebidaEm: string
  ocorridaEm: string | null
  lidaEm: string | null
}
export type ConsultaAvisos = {
  unread?: string
  type?: string
  severity?: string
  from?: string
  to?: string
  offset?: string
}
export type PaginaAvisos = {
  itens: Aviso[]
  total: number
  limite: number
  offset: number
  temProxima: boolean
}
export type ResumoInspecoes = {
  enabled: boolean
  asOf: string
  openOrders: number | null
  inProgressOrders: number | null
  completedOrders: number | null
  ordersWithNonconformities: number | null
}
export type RepositorioAvisos = {
  listar(frente: string, consulta: ConsultaAvisos, signal?: AbortSignal): Promise<PaginaAvisos>
  ler(id: string): Promise<void>
  resumo(frente: string, signal?: AbortSignal): Promise<ResumoInspecoes>
}
export function destinoAviso(aviso: Aviso) {
  if (aviso.programacaoId) return `/programacoes/${aviso.programacaoId}`
  if (aviso.tipo.startsWith('NONCONFORMITY_') && aviso.ncId)
    return `/nao-conformidades/${aviso.ncId}`
  return `/inspecoes/${aviso.inspecaoId}/checklist${aviso.revisaoId ? `?revisaoId=${aviso.revisaoId}` : ''}`
}
export const tiposAviso: Record<string, string> = {
  ServiceOrderOpened: 'Ordem de serviço aberta',
  ServiceOrderStarted: 'Inspeção iniciada',
  ServiceOrderCompleted: 'Inspeção concluída',
  ServiceOrderCancelled: 'Inspeção cancelada',
  NONCONFORMITY_OPENED: 'Não conformidade identificada',
  NONCONFORMITY_ASSIGNED: 'Correção atribuída',
  NONCONFORMITY_SUBMITTED: 'Correção aguardando verificação',
  NONCONFORMITY_APPROVED: 'Correção aprovada',
  NONCONFORMITY_REJECTED: 'Correção reprovada',
  NONCONFORMITY_REINSPECTION_LINKED: 'Reinspeção vinculada',
  EQUIPMENT_RELEASED: 'Equipamento liberado',
  EQUIPMENT_BLOCKED: 'Equipamento bloqueado',
  REPORT_AVAILABLE: 'Documento disponível',
  SYNCHRONIZATION_CONFLICT: 'Conflito de sincronização',
  SCHEDULE_RESERVED: 'Inspeção programada',
  SCHEDULE_RESCHEDULED: 'Programação alterada',
  SCHEDULE_RESTORED: 'Programação restaurada',
  SCHEDULE_CANCELLED: 'Programação cancelada',
  SCHEDULE_CANCELLATION_REQUESTED: 'Pedido de cancelamento',
  SCHEDULE_CANCELLATION_APPROVED: 'Cancelamento aprovado',
  SCHEDULE_CANCELLATION_REJECTED: 'Cancelamento recusado',
  SCHEDULE_STARTED: 'Execução da programação iniciada',
  SCHEDULE_FULFILLED: 'Programação atendida',
}
