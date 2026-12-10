import { diaAgenda, type RepositorioAgenda } from '../domain/dados'

function nomeComparavel(nome: string) {
  return nome.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR')
}

export function criarConsultaAtribuicoesHoje(repositorio: RepositorioAgenda) {
  return (inspetor: string, agora = new Date()) => {
    const hoje = diaAgenda(agora)
    const nome = nomeComparavel(inspetor)
    return repositorio
      .listar(agora)
      .filter(
        (item) =>
          item.situacao === 'PENDENTE' &&
          diaAgenda(new Date(item.programadaPara)) === hoje &&
          nomeComparavel(item.inspetor) === nome,
      )
      .sort((a, b) => a.programadaPara.localeCompare(b.programadaPara) || a.id.localeCompare(b.id))
  }
}
