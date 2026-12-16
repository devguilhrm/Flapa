import { requisitarApi } from '../../../../lib/api'
import type { LeituraEquipamento } from '../domain/leituras'

export function consultarLeiturasHttp(equipamentoId: string, signal?: AbortSignal) {
  return requisitarApi<LeituraEquipamento[]>(
    `service-orders/equipment/${encodeURIComponent(equipamentoId)}/readings`,
    { signal },
  )
}
