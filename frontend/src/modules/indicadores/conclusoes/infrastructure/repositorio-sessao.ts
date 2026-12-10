import type { RepositorioPeriodoConclusoes } from '../domain/contratos'
import type { TipoPeriodoConclusoes } from '../domain/periodo'

const chave = 'flapa-periodo-conclusoes-sessao'

export const repositorioPeriodoConclusoesSessao: RepositorioPeriodoConclusoes = {
  ler() {
    return JSON.parse(sessionStorage.getItem(chave) ?? 'null') as TipoPeriodoConclusoes | null
  },
  salvar(valor) {
    sessionStorage.setItem(chave, JSON.stringify(valor))
  },
}
