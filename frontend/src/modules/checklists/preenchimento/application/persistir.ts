import type { RespostaChecklist } from '../domain/dados'

export function criarPersistenciaPreenchimento<T>(repositorio: {
  salvar(revisao: string, versao: number, respostas: Record<string, RespostaChecklist>): Promise<T>
  salvarLocal(
    modelo: string,
    equipamento: string,
    respostas: Record<string, RespostaChecklist>,
  ): void
}) {
  return {
    async salvarLocal(
      modelo: string,
      equipamento: string,
      respostas: Record<string, RespostaChecklist>,
    ) {
      repositorio.salvarLocal(modelo, equipamento, respostas)
    },
    salvar: repositorio.salvar,
  }
}
