import type { DefinicoesChecklist, RepositorioRascunhosChecklist } from '../domain/contratos'
import type { ModeloChecklist } from '../domain/dados'

export function criarConsultaModelos(
  modelos: () => ModeloChecklist[],
  rascunhos: RepositorioRascunhosChecklist,
  definicoes: DefinicoesChecklist,
) {
  return {
    listarModelos(): ModeloChecklist[] {
      return modelos().map((modelo) => ({
        ...modelo,

        grupos: modelo.grupos.map((grupo) => ({
          ...grupo,

          itens: grupo.itens.map((item) => ({ ...item })),
        })),
      }))
    },
    buscarModeloPorCategoria(categoria: string): ModeloChecklist | undefined {
      return this.listarModelos().find((modelo) => modelo.categoria === categoria)
    },
    salvarRascunho: rascunhos.salvarRascunho.bind(rascunhos),
    buscarRascunho: rascunhos.buscarRascunho.bind(rascunhos),
    excluirRascunho: rascunhos.excluirRascunho.bind(rascunhos),
    existeRascunho: rascunhos.existeRascunho.bind(rascunhos),
    ...definicoes,
  }
}
