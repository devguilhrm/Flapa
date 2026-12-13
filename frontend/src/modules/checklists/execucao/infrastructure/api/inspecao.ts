import type { DadosExecucaoChecklist } from '../../domain/dados'

export type OrdemExecucaoDto = {
  id: string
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
    codigo: ordem.id,
    equipamento:
      [ordem.context?.fleetNumber, ordem.context?.equipmentName].filter(Boolean).join(' ') ||
      'Identificação não disponível',
    categoria: ordem.context?.categoryName ?? '',
    inspetor: ordem.context?.responsibleName ?? 'Não registrado',
  }
}
