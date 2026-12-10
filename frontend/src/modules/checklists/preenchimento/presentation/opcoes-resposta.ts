import type { CondicaoResposta } from '../domain/dados'

export const opcoesResposta: { valor: CondicaoResposta; rotulo: string }[] = [
  { valor: 'CONFORME', rotulo: 'Conforme' },
  { valor: 'NAO_CONFORME', rotulo: 'Não conforme' },
  { valor: 'NAO_APLICAVEL', rotulo: 'Não aplicável' },
]
