import { requisitarApi, requisitarPaginaApi } from '../../../../lib/api'
import type { Aviso, RepositorioAvisos } from '../domain/dados'
type AvisoDto = {
  id: string
  orderId: string | null
  scheduleId: string | null
  nonconformityId: string | null
  revisionId: string | null
  type: string
  reason: string | null
  severity: Aviso['criticidade']
  createdAt: string
  occurredAt: string | null
  readAt: string | null
}
export const avisosHttp: RepositorioAvisos = {
  async listar(frente, consulta, signal) {
    const pagina = await requisitarPaginaApi<AvisoDto>(
      `notifications?${new URLSearchParams({ ...consulta, workFrontId: frente, limit: '25', offset: consulta.offset ?? '0' })}`,
      { signal },
    )
    return {
      itens: pagina.itens.map((a) => ({
        id: a.id,
        inspecaoId: a.orderId,
        programacaoId: a.scheduleId,
        ncId: a.nonconformityId,
        revisaoId: a.revisionId,
        tipo: a.type,
        motivo: a.reason,
        criticidade: a.severity,
        recebidaEm: a.createdAt,
        ocorridaEm: a.occurredAt,
        lidaEm: a.readAt,
      })),
      total: pagina.total,
      limite: pagina.limite,
      offset: pagina.deslocamento,
      temProxima: pagina.temProxima,
    }
  },
  ler: (id) => requisitarApi(`notifications/${id}/read`, { method: 'POST' }),
  resumo: (frente, signal) =>
    requisitarApi(`notifications/summary?workFrontId=${encodeURIComponent(frente)}`, { signal }),
}
