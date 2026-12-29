import type { Agendamento, RepositorioAgendaLocal } from '../domain/dados'

function listar(): Agendamento[] {
  const itens = JSON.parse(localStorage.getItem('flapa-agenda-v1') ?? '[]')
  if (
    !Array.isArray(itens) ||
    itens.some((item) => !item?.id || !Number.isFinite(Date.parse(item.programadaPara)))
  ) {
    throw new Error('Não foi possível ler a agenda deste dispositivo.')
  }
  return itens
}

export const repositorioAgendaLocal: RepositorioAgendaLocal = {
  listar,
  adicionar(item) {
    localStorage.setItem('flapa-agenda-v1', JSON.stringify([...listar(), item]))
  },
  substituir(item) {
    const itens = listar()
    if (!itens.some((atual) => atual.id === item.id))
      throw new Error('Agendamento não encontrado neste dispositivo.')
    localStorage.setItem(
      'flapa-agenda-v1',
      JSON.stringify(itens.map((atual) => (atual.id === item.id ? item : atual))),
    )
  },
  remover(id) {
    localStorage.setItem(
      'flapa-agenda-v1',
      JSON.stringify(listar().filter((item) => item.id !== id)),
    )
  },
}
