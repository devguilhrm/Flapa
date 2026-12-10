import type { RepositorioPreferencias } from '../domain/contratos'
import { preferenciasPadrao, type PreferenciasAplicacao } from '../domain/dados'

export function criarGerenciadorPreferencias(repositorio: RepositorioPreferencias) {
  return {
    carregar(): PreferenciasAplicacao {
      try {
        return { ...preferenciasPadrao, ...repositorio.ler() }
      } catch {
        return { ...preferenciasPadrao }
      }
    },
    salvar: (preferencias: PreferenciasAplicacao) => repositorio.salvar(preferencias),
    restaurar() {
      repositorio.remover()
      return { ...preferenciasPadrao }
    },
  }
}
