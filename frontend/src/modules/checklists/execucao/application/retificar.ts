import type { PedidoRetificacao, RepositorioRetificacoes } from '../domain/revisoes'
export function criarRetificacao(repositorio: RepositorioRetificacoes) {
  return (pedido: PedidoRetificacao) => {
    if (!pedido.motivo.trim() || pedido.motivo.length > 4000)
      throw new Error('Informe um motivo de até 4000 caracteres.')
    return repositorio.retificar({ ...pedido, motivo: pedido.motivo.trim() })
  }
}
