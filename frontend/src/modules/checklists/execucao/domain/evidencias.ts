import type { RespostaChecklist } from '../../preenchimento/domain/dados'

export function evidenciasDaResposta(resposta: RespostaChecklist) {
  if (resposta.evidencias) return resposta.evidencias
  const ids = resposta.evidenciaIds ?? []
  return ids.map((id) => ({ id, nome: ids.length === 1 ? resposta.evidenciaNome || id : id }))
}

export function retirarEvidencia(resposta: RespostaChecklist, id: string): RespostaChecklist {
  const evidencias = evidenciasDaResposta(resposta).filter((arquivo) => arquivo.id !== id)
  return {
    ...resposta,
    evidencias,
    evidenciaIds: evidencias.map((arquivo) => arquivo.id),
    evidenciaNome: evidencias.map((arquivo) => arquivo.nome).join(', '),
  }
}

export type ImagemEvidencia = { conteudo: ArrayBuffer; tipo: 'image/png' | 'image/jpeg' }
export type ConsultaEvidencias = {
  consultar(id: string, signal?: AbortSignal): Promise<ImagemEvidencia>
}
