import { instanteNoFuso } from '../../../../lib/datetime'
import type { FiltroInspecao } from '../domain/consulta'
import type { ConsultaOrdens, RepositorioConsultaInspecoes } from '../domain/contratos'

const estados: Partial<Record<FiltroInspecao, ConsultaOrdens['status']>> = {
  EM_ABERTO: 'OPEN',
  EM_ANDAMENTO: 'IN_PROGRESS',
  CONCLUIDA: 'COMPLETED',
  CANCELADA: 'CANCELLED',
}

export function recorteConsultaOrdens(
  termo: string,
  filtro: FiltroInspecao,
  equipamento: string,
  inicio: string,
  fim: string,
  ordem: ConsultaOrdens['sort'],
): ConsultaOrdens {
  if (inicio && fim && inicio > fim)
    throw new Error('A data inicial deve ser anterior ou igual à final.')
  const consulta: ConsultaOrdens = {}
  if (termo.trim()) consulta.q = termo.trim()
  const status = estados[filtro]
  if (status) consulta.status = status
  if (equipamento) consulta.equipmentId = equipamento
  if (ordem === 'latest') consulta.sort = ordem
  if (inicio) consulta.from = instanteNoFuso(`${inicio}T00:00`)
  if (fim) {
    instanteNoFuso(`${fim}T00:00`)
    const dia = new Date(`${fim}T12:00:00Z`)
    dia.setUTCDate(dia.getUTCDate() + 1)
    consulta.to = instanteNoFuso(`${dia.toISOString().slice(0, 10)}T00:00`)
  }
  return consulta
}

export function criarConsultaInspecoesCentral(
  repositorio: RepositorioConsultaInspecoes,
  contexto: () => { frenteId?: string } | null,
) {
  return async (signal?: AbortSignal, consulta?: ConsultaOrdens) => {
    const frente = contexto()?.frenteId
    if (!frente) throw new Error('Selecione uma frente operacional antes de consultar inspeções.')
    return repositorio.listar(frente, signal, consulta)
  }
}
