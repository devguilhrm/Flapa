import type { ChecklistCategoria } from './categoria'
import type { ModeloChecklist, RespostaChecklist } from './dados'
export type RepositorioRascunhosChecklist = {
  salvarRascunho(
    modelo: string,
    equipamento: string,
    respostas: Record<string, RespostaChecklist>,
  ): void
  buscarRascunho(modelo: string, equipamento: string): Record<string, RespostaChecklist>
  excluirRascunho(modelo: string, equipamento: string): void
  existeRascunho(modelo: string, equipamento: string): boolean
}
export type DefinicoesChecklist = {
  buscarFormularioVersao(versao: string, categoria: string): Promise<ModeloChecklist>
  listarCategoriasChecklist(): Promise<ChecklistCategoria[]>
  buscarCategoriaChecklist(id: string): Promise<ChecklistCategoria>
  cadastrarCategoriaChecklist(modelo: string, categoria: string): Promise<ChecklistCategoria>
  excluirCategoriaChecklist(id: string): Promise<void>
}
