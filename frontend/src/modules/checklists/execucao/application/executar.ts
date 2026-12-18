import type { RespostaChecklist } from '../../preenchimento/domain/dados'
import type { RepositorioExecucaoChecklist } from '../domain/execucao'
import { calcularPendencias } from '../domain/pendencias'

export function criarExecucaoChecklist<Arquivo>(
  local: RepositorioExecucaoChecklist<Arquivo>,
  http: RepositorioExecucaoChecklist<Arquivo>,
) {
  const fonte = (demonstrativo: boolean) => (demonstrativo ? local : http)
  return {
    async carregar(id: string, demonstrativo = false, revisaoSelecionada?: string) {
      const dados = await fonte(demonstrativo).carregar(id, revisaoSelecionada)
      return {
        ...dados,
        pendencias: demonstrativo
          ? calcularPendencias(dados.checklist.grupos, dados.respostas)
          : dados.pendencias,
      }
    },
    salvar(
      revisao: string,
      versao: number,
      respostas: Record<string, RespostaChecklist>,
      demonstrativo = false,
    ) {
      return fonte(demonstrativo).salvar(revisao, versao, respostas)
    },
    enviarEvidencia(
      revisao: string,
      item: string,
      arquivo: Arquivo,
      versao: number,
      respostas: Record<string, RespostaChecklist>,
      demonstrativo = false,
    ) {
      if (!respostas[item]?.condicao)
        return Promise.reject(new Error('Selecione uma condição antes de anexar uma evidência.'))
      return fonte(demonstrativo).enviarEvidencia(revisao, item, arquivo, versao, respostas)
    },
    removerEvidencia(
      revisao: string,
      evidencia: string,
      versao: number,
      motivo: string,
      demonstrativo = false,
    ) {
      if (!motivo.trim()) return Promise.reject(new Error('Informe o motivo da remoção.'))
      return fonte(demonstrativo).removerEvidencia(revisao, evidencia, versao, motivo.trim())
    },
  }
}
