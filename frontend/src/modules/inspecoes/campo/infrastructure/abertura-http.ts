import { requisitarApi } from '../../../../lib/api'
import type { IniciarInspecaoAvulsa } from '../domain/abertura-avulsa'

export const iniciarAvulsaHttp: IniciarInspecaoAvulsa = async (comando) => {
  const recibo = await requisitarApi<{ orderId: string; revisionId: string }>(
    'service-orders/inspections',
    {
      method: 'POST',
      body: JSON.stringify({
        id: comando.id,
        revisionId: comando.revisaoId,
        equipmentId: comando.equipamentoId,
        checklistVersionId: comando.checklistVersionId,
      }),
    },
  )
  return { ordemId: recibo.orderId, revisaoId: recibo.revisionId }
}
