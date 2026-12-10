import type { TipoPeriodoConclusoes } from './periodo'

export interface RepositorioPeriodoConclusoes {
  ler(): TipoPeriodoConclusoes | null
  salvar(valor: TipoPeriodoConclusoes): void
}
