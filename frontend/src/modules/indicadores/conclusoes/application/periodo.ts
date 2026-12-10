import type { RepositorioPeriodoConclusoes } from '../domain/contratos'
import { periodoValido, type TipoPeriodoConclusoes } from '../domain/periodo'

export function criarPreferenciaPeriodoConclusoes(repositorio: RepositorioPeriodoConclusoes) {
  return {
    carregar(): TipoPeriodoConclusoes {
      try {
        const salvo = repositorio.ler()
        if (periodoValido(salvo)) return salvo
      } catch {
        /* A sessão pode estar indisponível. */
      }
      return { tipo: '7' }
    },
    salvar(valor: TipoPeriodoConclusoes) {
      try {
        repositorio.salvar(valor)
      } catch {
        /* O filtro continua funcionando nesta página. */
      }
    },
  }
}
