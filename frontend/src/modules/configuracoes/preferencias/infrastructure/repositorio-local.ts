import type { RepositorioPreferencias } from '../domain/contratos'
import type { PreferenciasAplicacao } from '../domain/dados'

const chave = 'flapa-preferencias-interface'

export const repositorioPreferenciasLocal: RepositorioPreferencias = {
  ler() {
    const armazenadas = localStorage.getItem(chave)
    return armazenadas ? (JSON.parse(armazenadas) as Partial<PreferenciasAplicacao>) : null
  },
  salvar(preferencias) {
    localStorage.setItem(chave, JSON.stringify(preferencias))
  },
  remover() {
    localStorage.removeItem(chave)
  },
}
