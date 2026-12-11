import {
  diaAgenda,
  type Agendamento,
  type RepositorioAgenda,
  type RepositorioAlteracoesExemplo,
} from '../domain/dados'
import linhas from './agenda-exemplo.json'

const chave = 'flapa-agenda-exemplos-v1'
type Alteracoes = Record<string, Agendamento | null>
function lerAlteracoes(): Alteracoes {
  const valor = JSON.parse(localStorage.getItem(chave) ?? '{}')
  if (!valor || typeof valor !== 'object' || Array.isArray(valor))
    throw new Error('Não foi possível ler as alterações dos exemplos.')
  return valor
}
export function alteracaoExemplo(id: string) {
  return lerAlteracoes()[id]
}
export function definirAlteracaoExemplo(id: string, item: Agendamento | null | undefined) {
  const alteracoes = lerAlteracoes()
  if (item === undefined) delete alteracoes[id]
  else alteracoes[id] = item
  localStorage.setItem(chave, JSON.stringify(alteracoes))
}

export const repositorioAlteracoesExemplo: RepositorioAlteracoesExemplo = {
  obter: alteracaoExemplo,
  definir: definirAlteracaoExemplo,
}

export const repositorioAgendaExemplo: RepositorioAgenda = {
  listar(agora) {
    const hoje = diaAgenda(agora)
    const alteracoes = lerAlteracoes()
    return linhas.flatMap((linha) => {
      if (alteracoes[linha.id] === null) return []
      if (alteracoes[linha.id]) return [{ ...alteracoes[linha.id]!, exemplo: true }]
      const data = new Date(`${hoje}T12:00:00Z`)
      data.setUTCDate(data.getUTCDate() + linha.dias)
      return [
        {
          ...linha,
          exemplo: true,
          programadaPara: `${data.toISOString().slice(0, 10)}T${linha.horario}:00-03:00`,
          situacao: linha.situacao as Agendamento['situacao'],
        },
      ]
    })
  },
}
