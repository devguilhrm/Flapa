import type { RespostaChecklist } from '../../preenchimento/domain/dados'
import type { ConsultaEvidencias } from '../domain/evidencias'
import { evidenciasDaResposta } from '../domain/evidencias'
export function criarConsultaEvidencia(repositorio: ConsultaEvidencias) {
  return (resposta: RespostaChecklist, id: string, signal?: AbortSignal) => {
    if (!evidenciasDaResposta(resposta).some((arquivo) => arquivo.id === id))
      return Promise.reject(
        new Error('A evidência não pertence a esta resposta. Recarregue a revisão.'),
      )
    return repositorio.consultar(id, signal)
  }
}
