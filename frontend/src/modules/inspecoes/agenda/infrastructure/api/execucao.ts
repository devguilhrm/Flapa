import type { ExecucaoProgramada } from '../../domain/dados'

export type ExecucaoProgramadaDto = {
  orderId: string
  revisionId: string
  checklistVersionId: string
}

export function converterExecucao(item: ExecucaoProgramadaDto): ExecucaoProgramada {
  return {
    ordemId: item.orderId,
    revisaoId: item.revisionId,
    checklistVersionId: item.checklistVersionId,
  }
}
