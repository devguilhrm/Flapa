import type { FonteAgendaConclusoes } from '../domain/dados'

export function criarFonteAgendaConclusoes(fontes: FonteAgendaConclusoes[]): FonteAgendaConclusoes {
  return { listar: (agora) => fontes.flatMap((fonte) => fonte.listar(agora)) }
}
