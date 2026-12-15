import type { RepositorioModoChecklist } from '../domain/contratos'

export function criarPreferenciaModoChecklist(repositorio: RepositorioModoChecklist) {
  return {
    carregar() {
      try {
        return repositorio.ler()
      } catch {
        return true
      }
    },
    salvar: (modoLocal: boolean) => repositorio.salvar(modoLocal),
  }
}
