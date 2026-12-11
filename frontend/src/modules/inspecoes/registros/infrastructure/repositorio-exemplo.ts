import type { Inspecao } from '../domain/dados'
import type { RepositorioInspecoes } from '../domain/repositorio'
export function criarRepositorioInspecoesExemplo(iniciais: Inspecao[]): RepositorioInspecoes {
  let itens = [...iniciais]
  return {
    listar: () => [...itens],
    salvar: (novos) => {
      itens = [...novos]
    },
  }
}
