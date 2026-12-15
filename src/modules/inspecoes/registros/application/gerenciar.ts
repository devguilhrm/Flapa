import type { Inspecao } from '../domain/dados'
import type { RepositorioInspecoes } from '../domain/repositorio'
export function criarInspecoes(repositorio: RepositorioInspecoes) {
  const listar = () => repositorio.listar()
  return {
    listar,
    buscarPorId: (id: string) => listar().find((item) => item.id === id),
    buscar(termo: string) {
      const pesquisa = termo.trim().toLocaleLowerCase('pt-BR')
      return listar().filter(
        (item) =>
          !pesquisa ||
          [
            item.frota,
            item.equipamento,
            item.categoria,
            item.inspetor,
            item.modeloChecklist,
            item.status,
            item.resultado,
          ].some((valor) => valor?.toLocaleLowerCase('pt-BR').includes(pesquisa)),
      )
    },
    listarPorStatus: (status: Inspecao['status']) =>
      listar().filter((item) => item.status === status),
    cadastrar(item: Inspecao) {
      repositorio.salvar([...listar(), item])
    },
    atualizar(id: string, dados: Partial<Inspecao>) {
      const anteriores = listar()
      if (!anteriores.some((item) => item.id === id)) return false
      repositorio.salvar(anteriores.map((item) => (item.id === id ? { ...item, ...dados } : item)))
      return true
    },
    excluir(id: string) {
      const anteriores = listar()
      if (!anteriores.some((item) => item.id === id)) return false
      repositorio.salvar(anteriores.filter((item) => item.id !== id))
      return true
    },
  }
}
