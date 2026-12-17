import type { RespostaChecklist } from '../../../preenchimento/domain/dados'
export function converterRespostas(respostas: Record<string, RespostaChecklist>) {
  const conditions = {
    CONFORME: 'CONFORMING',
    NAO_CONFORME: 'NONCONFORMING',
    NAO_APLICAVEL: 'NOT_APPLICABLE',
  } as const
  return Object.entries(respostas).flatMap(([itemId, resposta]) =>
    resposta.condicao
      ? [{ itemId, condition: conditions[resposta.condicao], observation: resposta.observacao }]
      : [],
  )
}
