import type { RepositorioOcorrencias } from '../domain/contratos'
import type { AtualizacaoTratamento } from '../domain/dados'
import { encaminharOcorrencia, tratarOcorrencia } from '../domain/tratamento'
export function criarTratamentoOcorrencias(
  ocorrencias: { listar: RepositorioOcorrencias['ler']; salvar: RepositorioOcorrencias['salvar'] },
  agora: () => Date,
  ator: () => string,
) {
  return {
    atualizar(id: string, atualizacao: AtualizacaoTratamento) {
      const itens = ocorrencias.listar()
      const atual = itens.find((item) => item.id === id)
      if (!atual) return undefined
      const nova = tratarOcorrencia(atual, atualizacao, { agora: agora(), ator: ator() })
      const resultado = itens.map((item) => (item.id === id ? nova : item))
      ocorrencias.salvar(resultado)
      return resultado
    },
    encaminhar(id: string) {
      const contexto = { agora: agora(), ator: ator() }
      const resultado = ocorrencias
        .listar()
        .map((item) => (item.id === id ? encaminharOcorrencia(item, contexto) : item))
      ocorrencias.salvar(resultado)
      return resultado
    },
  }
}
