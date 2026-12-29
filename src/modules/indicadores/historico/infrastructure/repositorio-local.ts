import type { Evento, RepositorioHistorico } from '../domain/dados'

export const repositorioHistoricoLocal: RepositorioHistorico = {
  ler() {
    const dados: unknown = JSON.parse(
      localStorage.getItem('flapa-historico-operacional-v1') ?? '[]',
    )
    if (
      !Array.isArray(dados) ||
      dados.some((item) => !item.id || !item.quando || Number.isNaN(Date.parse(item.quando)))
    )
      throw new Error('Histórico local inválido.')
    return dados as Evento[]
  },
  salvar(eventos) {
    localStorage.setItem('flapa-historico-operacional-v1', JSON.stringify(eventos))
  },
}
