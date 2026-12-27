import { requisitarApi } from '../../../../lib/api'
import { executarExclusivoNoNavegador } from '../../../../lib/exclusao-local'
import type { ComandoUso, EstadoUso, PendenciaUso, TransporteUso } from '../domain/dados'
export const transporteUso: TransporteUso = {
  async consultar(id, signal) {
    let estado: EstadoUso | undefined
    const itens: EstadoUso['history']['items'] = []
    for (let offset = 0; ; ) {
      const pagina = await requisitarApi<EstadoUso>(
        `catalog/equipment/${id}/release?limit=50&offset=${offset}`,
        { signal },
      )
      if (!pagina.history || !['UNRECORDED', 'BLOCKED', 'RELEASED'].includes(pagina.state))
        throw new Error('Resposta inválida ao consultar liberação.')
      estado ??= pagina
      itens.push(...pagina.history.items)
      if (!pagina.history.hasNext)
        return { ...estado, history: { ...pagina.history, items: itens } }
      if (!pagina.history.items.length) throw new Error('A consulta de decisões não avançou.')
      offset += pagina.history.items.length
    }
  },
  decidir: (comando) =>
    requisitarApi(`service-orders/revisions/${comando.revisionId}/release-decisions`, {
      method: 'POST',
      body: JSON.stringify({
        id: comando.id,
        expectedEquipmentVersion: comando.expectedEquipmentVersion,
        released: comando.released,
        reason: comando.reason,
      }),
    }),
}
const prefixo = 'flapa:decisao-uso:v1:'
export const pendenciasUso: PendenciaUso = {
  ler(chave) {
    const raw = localStorage.getItem(prefixo + chave)
    if (!raw) return null
    const c: ComandoUso = JSON.parse(raw)
    if (
      !c.id ||
      !c.equipmentId ||
      !c.revisionId ||
      !Number.isSafeInteger(c.expectedEquipmentVersion) ||
      typeof c.released !== 'boolean' ||
      typeof c.reason !== 'string'
    )
      throw new Error('Decisão local inválida; conteúdo preservado.')
    return c
  },
  guardar: (chave, c) => localStorage.setItem(prefixo + chave, JSON.stringify(c)),
  remover: (chave) => localStorage.removeItem(prefixo + chave),
  exclusivo: (chave, acao) => executarExclusivoNoNavegador(prefixo + chave, acao),
}
