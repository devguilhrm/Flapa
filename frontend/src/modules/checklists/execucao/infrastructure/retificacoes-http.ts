import { requisitarApi } from '../../../../lib/api'
import type { RepositorioRetificacoes } from '../domain/revisoes'
export const retificacoesHttp: RepositorioRetificacoes = {
  retificar: (pedido) =>
    requisitarApi(`service-orders/revisions/${pedido.origemId}/rectifications`, {
      method: 'POST',
      body: JSON.stringify({ id: pedido.id, reason: pedido.motivo }),
    }),
}
