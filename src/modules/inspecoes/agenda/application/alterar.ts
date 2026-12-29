import type {
  Agendamento,
  RepositorioAgendaLocal,
  RepositorioAlteracoesExemplo,
} from '../domain/dados'

export function criarAlteracoesAgenda(
  local: RepositorioAgendaLocal,
  exemplos: RepositorioAlteracoesExemplo,
) {
  return {
    remover: (id: string) => local.remover(id),
    restaurar: (item: Agendamento) => local.adicionar(item),
    restaurarEdicao: (item: Agendamento) => local.substituir(item),
    obterAlteracaoExemplo: (id: string) => exemplos.obter(id),
    salvarAlteracaoExemplo: (id: string, item: Agendamento | null | undefined) =>
      exemplos.definir(id, item),
  }
}
