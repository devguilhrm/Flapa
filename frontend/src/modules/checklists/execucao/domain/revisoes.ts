export type RevisaoInspecao = {
  id: string
  numero: number
  status: 'RASCUNHO' | 'SELADA'
  origemId: string | null
  motivo: string | null
}
export type PedidoRetificacao = { id: string; origemId: string; motivo: string }
export type RepositorioRetificacoes = {
  retificar(pedido: PedidoRetificacao): Promise<{ id: string }>
}
