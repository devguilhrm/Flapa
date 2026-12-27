import type { DadosExecucaoChecklist } from '../../domain/dados'

export type OrdemExecucaoDto = {
  id: string
  equipmentId?: string
  status: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'
  context?: {
    fleetNumber: string | null
    equipmentName: string | null
    categoryName: string | null
    responsibleName: string | null
  } | null
}

export function converterIdentificacaoInspecao(
  ordem: OrdemExecucaoDto,
): DadosExecucaoChecklist['inspecao'] {
  return {
    id: ordem.id,
    equipamentoId: ordem.equipmentId,
    codigo: ordem.id,
    equipamento:
      [ordem.context?.fleetNumber, ordem.context?.equipmentName].filter(Boolean).join(' ') ||
      'Identificação não disponível',
    categoria: ordem.context?.categoryName ?? '',
    inspetor: ordem.context?.responsibleName ?? 'Não registrado',
  }
}

export type HistoricoRevisoesDto = {
  revisions: {
    id: string
    number: number
    status: 'DRAFT' | 'SEALED'
    version: number
    sourceRevisionId?: string | null
    reason?: string | null
  }[]
}
export type AnomaliaPreservadaDto = {
  id: string
  itemId: string
  componentId: string
  defectTypeId: string
  severity: import('../../domain/conclusao').GravidadeAnomalia
  description: string
}
export function converterHistoricoRevisoes(
  dto: HistoricoRevisoesDto,
): import('../../domain/revisoes').RevisaoInspecao[] {
  return [...dto.revisions]
    .sort((a, b) => b.number - a.number)
    .map((revisao) => ({
      id: revisao.id,
      numero: revisao.number,
      status: revisao.status === 'SEALED' ? 'SELADA' : 'RASCUNHO',
      origemId: revisao.sourceRevisionId ?? null,
      motivo: revisao.reason ?? null,
    }))
}
export function converterAnomaliaPreservada(
  dto: AnomaliaPreservadaDto,
): import('../../domain/conclusao').AnomaliaConclusao {
  return {
    id: dto.id,
    itemId: dto.itemId,
    componenteId: dto.componentId,
    tipoDefeitoId: dto.defectTypeId,
    gravidade: dto.severity,
    descricao: dto.description,
    existente: true,
  }
}
