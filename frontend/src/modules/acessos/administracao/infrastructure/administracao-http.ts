import { requisitarApi } from '../../../../lib/api'
import type { RepositorioAdministracao } from '../domain/contratos'
export const administracaoHttp: RepositorioAdministracao = {
  async frentes(signal) {
    return (
      await requisitarApi<{ id: string; name: string }[]>('catalog/work-fronts', { signal })
    ).map((item) => ({ id: item.id, nome: item.name }))
  },
  async enviar(pedido) {
    const path =
      pedido.tipo === 'frente'
        ? 'work-fronts'
        : pedido.tipo === 'usuario'
          ? 'users'
          : `users/${encodeURIComponent(pedido.usuarioId)}/work-fronts/${encodeURIComponent(pedido.frenteId)}`
    const body =
      pedido.tipo === 'frente'
        ? { id: pedido.id, name: pedido.nome.trim(), code: pedido.codigo.trim() }
        : pedido.tipo === 'usuario'
          ? {
              id: pedido.id,
              subject: pedido.id,
              name: pedido.nome.trim(),
              role: pedido.perfil,
              workFrontId: pedido.frenteId,
            }
          : {}
    await requisitarApi(`catalog/${path}`, { method: 'POST', body: JSON.stringify(body) })
  },
}
