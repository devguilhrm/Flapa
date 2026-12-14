import type { PedidoPreparacao, RepositorioPreparacao } from '../domain/preparacao'
import { validarPreparacao } from '../domain/preparacao'
export function criarRegistroPreparacao(repositorio: RepositorioPreparacao) {
  return (pedido: PedidoPreparacao) => {
    validarPreparacao(pedido.conteudo)
    return repositorio.registrar(pedido)
  }
}
