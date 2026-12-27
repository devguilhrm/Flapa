import { requisitarPaginaApi } from '../../../../lib/api'
import type { ConsultaTratamento } from '../../ocorrencias/domain/contratos'
import type {
  CriticidadeNaoConformidade,
  SituacaoNaoConformidade,
} from '../../ocorrencias/domain/dados'
type Severity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
type State = 'OPEN' | 'ASSIGNED' | 'IN_PROGRESS' | 'AWAITING_REVIEW' | 'COMPLETED' | 'CANCELLED'
const severidades: Record<Severity, CriticidadeNaoConformidade> = {
  LOW: 'BAIXA',
  MEDIUM: 'MEDIA',
  HIGH: 'ALTA',
  CRITICAL: 'CRITICA',
}
const estados: Record<State, SituacaoNaoConformidade> = {
  OPEN: 'NOVA',
  ASSIGNED: 'ATRIBUIDA',
  IN_PROGRESS: 'EM_TRATAMENTO',
  AWAITING_REVIEW: 'AGUARDANDO_VERIFICACAO',
  COMPLETED: 'RESOLVIDA',
  CANCELLED: 'CANCELADA',
}
import type { OcorrenciaInspecao } from '../domain/ocorrencia'
type OcorrenciaDto = {
  id: string
  responseId: string
  revisionId: string
  orderId: string
  equipmentId: string
  nonconformityId: string | null
  fleetNumber: string
  equipmentName: string
  itemDescription: string
  description: string
  severity: Severity | null
  status: State | 'UNCLASSIFIED'
  componentName: string | null
  defectTypeName: string | null
  responsibleName: string | null
  deadline: string | null
  recordedAt: string
}
export async function consultarOcorrenciasHttp(
  frenteId: string,
  consulta: ConsultaTratamento,
  signal?: AbortSignal,
): Promise<OcorrenciaInspecao[]> {
  const itens: OcorrenciaInspecao[] = []
  for (let offset = 0; ; offset += 100) {
    const pagina = await requisitarPaginaApi<OcorrenciaDto>(
      `service-orders/occurrences?${new URLSearchParams({ ...consulta, workFrontId: frenteId, limit: '100', offset: String(offset) })}`,
      { signal },
    )
    itens.push(
      ...pagina.itens.map((item): OcorrenciaInspecao => {
        return {
          id: item.id,
          codigo: item.nonconformityId ?? item.responseId,
          equipamentoId: item.equipmentId,
          frota: item.fleetNumber,
          equipamento: item.equipmentName,
          item: item.itemDescription,
          tipoDefeito: item.defectTypeName ?? item.description,
          responsavel: item.responsibleName ?? '',
          prazo: item.deadline ?? '',
          criticidade: item.severity ? severidades[item.severity] : 'NAO_CLASSIFICADA',
          situacao: item.status === 'UNCLASSIFIED' ? 'SEM_NC' : estados[item.status],
          naoConformidadeId: item.nonconformityId ?? undefined,
          ordemId: item.orderId,
          revisaoId: item.revisionId,
        }
      }),
    )
    if (!pagina.temProxima) return itens
    if (!pagina.itens.length)
      throw new Error('A paginação de ocorrências não avançou. Atualize a consulta.')
  }
}
