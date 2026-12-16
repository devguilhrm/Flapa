import type { ConsultaInspecoesCentral, SituacaoInspecao } from '../../domain/dados'

export type OrdemDto = {
  id: string
  equipmentId: string
  workFrontId: string
  createdBy: string
  status: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'
  version: number
  cancellationReason?: string | null
  openedAt: string
  responsibleId: string | null
  startedAt: string | null
  completedAt: string | null
  context: {
    fleetNumber: string
    equipmentName: string
    manufacturerName: string
    categoryName: string
    workFrontName: string
    authorName: string
    responsibleName: string | null
    revisionId: string | null
    revisionNumber?: number | null
    revisionStatus: 'DRAFT' | 'SEALED' | null
    revisionVersion: number | null
    checklistName: string | null
    checklistVersionId: string | null
    progress: number
  }
}
const estados: Record<OrdemDto['status'], SituacaoInspecao> = {
  OPEN: 'EM_ABERTO',
  IN_PROGRESS: 'EM_ANDAMENTO',
  COMPLETED: 'CONCLUIDA',
  CANCELLED: 'CANCELADA',
}
export function converterOrdem(item: OrdemDto): {
  equipamento: ConsultaInspecoesCentral['equipamentos'][number]
  inspecao: ConsultaInspecoesCentral['inspecoes'][number]
} {
  const contexto = item.context
  const equipamento = {
    id: item.equipmentId,
    frota: contexto.fleetNumber,
    modelo: contexto.equipmentName,
    fabricante: contexto.manufacturerName,
    categoria: contexto.categoryName,
    frenteAtual: contexto.workFrontName,
    frente_atual_id: item.workFrontId,
    ativo: true,
  }
  const inspecao = {
    id: item.id,
    codigo: item.id,
    equipamento_id: item.equipmentId,
    titulo: contexto.checklistName ?? 'Inspeção em preparação',
    responsavel: contexto.responsibleName ?? 'Ainda não iniciada',
    iniciadaEm: item.startedAt
      ? new Intl.DateTimeFormat('pt-BR', {
          timeZone: 'America/Recife',
          dateStyle: 'short',
          timeStyle: 'short',
        }).format(new Date(item.startedAt))
      : 'Ainda não iniciada',
    situacao: estados[item.status],
    progresso: contexto.progress,
    versaoOrdem: item.version,
    revisaoCorrente:
      contexto.revisionId &&
      contexto.revisionNumber &&
      contexto.revisionVersion &&
      contexto.revisionStatus
        ? {
            id: contexto.revisionId,
            numero: contexto.revisionNumber,
            versao: contexto.revisionVersion,
            situacao: contexto.revisionStatus,
          }
        : undefined,
    motivoCancelamento: item.cancellationReason,
  }
  return { equipamento, inspecao }
}
