import { chaveContextual } from '../../../../lib/contexto-local'
import type { RespostaChecklist } from '../domain/dados'

export const rascunhosChecklistLocal = {
  salvarRascunho(
    modeloId: string,
    equipamentoId: string,
    respostas: Record<string, RespostaChecklist>,
  ): void {
    const chave = this.criarChaveRascunho(modeloId, equipamentoId)

    localStorage.setItem(chave, JSON.stringify(respostas))
  },
  buscarRascunho(modeloId: string, equipamentoId: string): Record<string, RespostaChecklist> {
    try {
      const dados = localStorage.getItem(this.criarChaveRascunho(modeloId, equipamentoId))

      if (!dados) return {}

      return JSON.parse(dados) as Record<string, RespostaChecklist>
    } catch {
      return {}
    }
  },
  excluirRascunho(modeloId: string, equipamentoId: string): void {
    localStorage.removeItem(this.criarChaveRascunho(modeloId, equipamentoId))
  },
  criarChaveRascunho(modeloId: string, equipamentoId: string): string {
    return chaveContextual(`flapa-checklist-rascunho-${modeloId}-${equipamentoId}`)
  },
  existeRascunho(modelo: string, equipamento: string) {
    return localStorage.getItem(this.criarChaveRascunho(modelo, equipamento)) !== null
  },
}
