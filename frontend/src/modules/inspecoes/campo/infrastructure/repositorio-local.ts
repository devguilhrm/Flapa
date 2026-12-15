import { chaveContextual } from '../../../../lib/contexto-local'
import type { RepositorioInspecaoCampo } from '../domain/contratos'
import type { EstadoInspecaoCampo } from '../domain/dados'

export const chaveInspecaoCampo = 'flapa-inspecao-campo-demo-v1'

export const repositorioInspecaoCampoLocal: RepositorioInspecaoCampo = {
  existe: () => localStorage.getItem(chaveContextual(chaveInspecaoCampo)) !== null,
  ler() {
    const salvo = localStorage.getItem(chaveContextual(chaveInspecaoCampo))
    return salvo ? (JSON.parse(salvo) as Partial<EstadoInspecaoCampo>) : null
  },
  salvar(estado) {
    localStorage.setItem(chaveContextual(chaveInspecaoCampo), JSON.stringify(estado))
  },
}
