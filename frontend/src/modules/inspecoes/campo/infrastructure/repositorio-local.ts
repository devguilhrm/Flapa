import type { RepositorioInspecaoCampo } from '../domain/contratos'
import type { EstadoInspecaoCampo } from '../domain/dados'

export const chaveInspecaoCampo = 'flapa-inspecao-campo-demo-v1'

export const repositorioInspecaoCampoLocal: RepositorioInspecaoCampo = {
  existe: () => localStorage.getItem(chaveInspecaoCampo) !== null,
  ler() {
    const salvo = localStorage.getItem(chaveInspecaoCampo)
    return salvo ? (JSON.parse(salvo) as Partial<EstadoInspecaoCampo>) : null
  },
  salvar(estado) {
    localStorage.setItem(chaveInspecaoCampo, JSON.stringify(estado))
  },
}
