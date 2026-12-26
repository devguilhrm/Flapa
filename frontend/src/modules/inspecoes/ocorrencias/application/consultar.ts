import type { ConsultaTratamento } from '../domain/contratos'
import type { SituacaoNaoConformidade } from '../domain/dados'

const estados: Record<SituacaoNaoConformidade, NonNullable<ConsultaTratamento['status']>> = {
  NOVA: 'OPEN',
  ATRIBUIDA: 'ASSIGNED',
  EM_TRATAMENTO: 'IN_PROGRESS',
  AGUARDANDO_VERIFICACAO: 'AWAITING_REVIEW',
  RESOLVIDA: 'COMPLETED',
  CANCELADA: 'CANCELLED',
}
export function lerSituacaoTratamento(valor: string | null): 'TODAS' | SituacaoNaoConformidade {
  return valor && Object.hasOwn(estados, valor) ? (valor as SituacaoNaoConformidade) : 'TODAS'
}
export function recorteTratamento(
  termo: string,
  situacao: 'TODAS' | SituacaoNaoConformidade,
): ConsultaTratamento {
  return {
    ...(termo.trim() ? { q: termo.trim() } : {}),
    ...(situacao !== 'TODAS' ? { status: estados[situacao] } : {}),
  }
}
