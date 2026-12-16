import type { Agendamento } from '../../domain/dados'

export type ProgramacaoDto = {
  id: string
  equipmentId: string
  responsibleId: string
  workFrontId: string
  startsAt: string
  endsAt: string
  status: 'RESERVED' | 'FULFILLED' | 'CANCELLED'
  version: number
  orderId: string | null
  cancellationRequest: {
    id: string
    state: string
    reason: string
    decisionReason: string | null
  } | null
  context: {
    fleetNumber: string
    equipmentName: string
    categoryName: string
    responsibleName: string
    workFrontName: string
    checklistVersionId: string | null
    checklistName: string | null
    operator: string
    nonconformityId: string | null
    reportId: string | null
  }
}
export function converterProgramacao(item: ProgramacaoDto): Agendamento {
  return {
    id: item.id,
    equipamentoId: item.equipmentId,
    frota: item.context.fleetNumber,
    categoria: item.context.categoryName,
    equipamento: item.context.equipmentName,
    inspetor: item.context.responsibleName,
    frente: item.context.workFrontName,
    checklist: item.context.checklistName ?? 'Selecionar ao iniciar',
    operador: item.context.operator,
    duracaoMinutos: (Date.parse(item.endsAt) - Date.parse(item.startsAt)) / 60000,
    programadaPara: item.startsAt,
    situacao:
      item.status === 'FULFILLED'
        ? 'ATENDIDA'
        : item.status === 'CANCELLED'
          ? 'CANCELADA'
          : 'PENDENTE',
    central: {
      versao: item.version,
      responsavelId: item.responsibleId,
      checklistVersionId: item.context.checklistVersionId,
      ordemId: item.orderId,
      documentoId: item.context.reportId,
      naoConformidadeId: item.context.nonconformityId,
      pedidoCancelamento: item.cancellationRequest,
    },
  }
}
