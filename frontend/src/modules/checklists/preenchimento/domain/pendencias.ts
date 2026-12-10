import type { GrupoChecklist, RespostaChecklist } from './dados'

export function consultarPendencias(
  grupos: GrupoChecklist[],
  respostas: Record<string, RespostaChecklist>,
  demonstrativo: boolean,
) {
  const pendencias: Record<string, string[]> = {}
  for (const grupo of grupos)
    for (const item of grupo.itens) {
      const resposta = respostas[item.id]
      const faltantes: string[] = []
      if (item.obrigatorio && !resposta?.condicao) faltantes.push('Selecione uma resposta.')
      if (resposta?.condicao === 'NAO_APLICAVEL' && !resposta.observacao.trim())
        faltantes.push('Justifique por que o item não se aplica.')
      if (resposta?.condicao === 'NAO_CONFORME') {
        if (item.exigeObservacaoNc && !resposta.observacao.trim())
          faltantes.push('Descreva o problema encontrado.')
        const temEvidencia = demonstrativo
          ? Boolean(resposta.evidenciaNome)
          : Boolean(resposta.evidenciaIds?.length)
        if (item.exigeEvidenciaNc && !temEvidencia)
          faltantes.push(
            demonstrativo
              ? 'Selecione uma referência de evidência.'
              : 'Anexe a evidência obrigatória.',
          )
      }
      if (faltantes.length) pendencias[item.id] = faltantes
    }
  return pendencias
}
