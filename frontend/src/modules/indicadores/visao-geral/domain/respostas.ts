import type {
  ModeloChecklist,
  RespostaChecklist,
} from '../../../checklists/preenchimento/domain/dados'

export function resumoRespostas(
  modelo: ModeloChecklist,
  respostas: Record<string, RespostaChecklist>,
) {
  const itens = modelo.grupos.flatMap((grupo) => grupo.itens)
  const respondidos = itens.filter((item) => respostas[item.id]?.condicao).length
  const pendencias = itens.filter((item) => {
    const resposta = respostas[item.id]
    return (
      (item.obrigatorio && !resposta?.condicao) ||
      (resposta?.condicao === 'NAO_CONFORME' &&
        ((item.exigeObservacaoNc && !resposta.observacao?.trim()) ||
          (item.exigeEvidenciaNc && !resposta.evidenciaIds?.length && !resposta.evidenciaNome)))
    )
  }).length
  return {
    progresso: itens.length ? Math.round((respondidos / itens.length) * 100) : 0,
    pendencias,
  }
}
