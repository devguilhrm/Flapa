import type { RepositorioRegistrosRemovidos } from '../domain/repositorio'

const prefixo = 'flapa:consulta-oculta:v2:'

/** Preferência privada da sessão da aba. Não importa a antiga ocultação global. */
export function criarRegistrosRemovidosDaSessao(
  contexto: () => string,
): RepositorioRegistrosRemovidos {
  const chave = () => prefixo + contexto()
  return {
    listar() {
      const itens: unknown = JSON.parse(sessionStorage.getItem(chave()) ?? '[]')
      if (
        !Array.isArray(itens) ||
        itens.some(
          (item) =>
            !item ||
            (item.tipo !== 'inspecao' && item.tipo !== 'nao-conformidade') ||
            typeof item.id !== 'string',
        )
      ) {
        throw new Error('Não foi possível ler as ocultações desta sessão.')
      }
      return itens
    },
    salvar(itens) {
      sessionStorage.setItem(chave(), JSON.stringify(itens))
    },
  }
}

/** Logout limpa apenas preferências de consulta; cópias offline e filas são preservadas. */
export function limparOcultacoesDaConsulta() {
  const chaves = Array.from({ length: sessionStorage.length }, (_, indice) =>
    sessionStorage.key(indice),
  )
  chaves.forEach((chave) => {
    if (chave?.startsWith(prefixo)) sessionStorage.removeItem(chave)
  })
}
