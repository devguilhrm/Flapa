import { chaveContextual } from '../../../../lib/contexto-local'
import type { RepositorioPreferencias } from '../domain/contratos'
import type { PreferenciasAplicacao } from '../domain/dados'

const chave = 'flapa-preferencias-interface'

export const repositorioPreferenciasLocal: RepositorioPreferencias = {
  ler() {
    const armazenadas = localStorage.getItem(chaveContextual(chave))
    return armazenadas ? (JSON.parse(armazenadas) as Partial<PreferenciasAplicacao>) : null
  },
  salvar(preferencias) {
    localStorage.setItem(
      chaveContextual(chave),
      JSON.stringify(
        chaveContextual(chave) === chave
          ? preferencias
          : { salvarRascunhoAutomaticamente: preferencias.salvarRascunhoAutomaticamente },
      ),
    )
  },
  remover() {
    localStorage.removeItem(chaveContextual(chave))
  },
}
