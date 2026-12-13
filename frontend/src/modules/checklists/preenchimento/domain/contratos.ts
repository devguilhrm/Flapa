import type { RespostaChecklist } from './dados'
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
