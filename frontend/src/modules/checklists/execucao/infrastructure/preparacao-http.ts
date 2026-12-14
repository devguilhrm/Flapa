import { requisitarApi } from '../../../../lib/api'
import type { RepositorioPreparacao } from '../domain/preparacao'
import { comandoPreparacao } from './api/preparacao'
export const preparacaoHttp: RepositorioPreparacao = {
  async registrar(pedido) {
    const resultado = await requisitarApi<{ version: number }>(
      `service-orders/revisions/${pedido.revisaoId}/preparation`,
      {
        method: 'POST',
        body: JSON.stringify(comandoPreparacao(pedido)),
      },
    )
    return { versao: resultado.version }
  },
}
