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

/** Dias locais inclusivos na tela; API recebe intervalo de instantes [from,to). */
export function periodoTratamento(
  inicio: string,
  fim: string,
): Pick<ConsultaTratamento, 'from' | 'to'> {
  const instante = (data: string) => `${data}T03:00:00.000Z`
  const seguinte = fim
    ? new Date(Date.parse(`${fim}T00:00:00Z`) + 86400000).toISOString().slice(0, 10)
    : ''
  return {
    ...(inicio ? { from: instante(inicio) } : {}),
    ...(seguinte ? { to: instante(seguinte) } : {}),
  }
}
