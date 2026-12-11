import type { GrupoChecklist, RespostaChecklist } from './dados'
export type RequisitoPendente = 'resposta' | 'justificativaNa' | 'observacaoNc' | 'evidenciaNc'
export function consultarRequisitos(
  grupos: GrupoChecklist[],
  respostas: Record<string, RespostaChecklist>,
  politica: { justificarNa: boolean; evidencia: 'nome' | 'id' },
) {
  const resultado: Record<string, RequisitoPendente[]> = {}
  for (const grupo of grupos)
    for (const item of grupo.itens) {
      const resposta = respostas[item.id]
      const faltantes: RequisitoPendente[] = []
      const evidencia =
        politica.evidencia === 'nome'
          ? Boolean(resposta?.evidenciaNome)
          : Boolean(resposta?.evidenciaIds?.length)
      if (item.obrigatorio && !resposta?.condicao) faltantes.push('resposta')
      if (
        politica.justificarNa &&
        resposta?.condicao === 'NAO_APLICAVEL' &&
        !resposta.observacao.trim() &&
        !resposta.evidenciaIds?.length
      )
        faltantes.push('justificativaNa')
      if (resposta?.condicao === 'NAO_CONFORME') {
        if (item.exigeObservacaoNc && !resposta.observacao.trim()) faltantes.push('observacaoNc')
        if (item.exigeEvidenciaNc && !evidencia) faltantes.push('evidenciaNc')
      }
      if (faltantes.length) resultado[item.id] = faltantes
    }
  return resultado
}
