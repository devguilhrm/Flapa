import type { EstadoInspecaoCampo } from './dados'

export interface RepositorioInspecaoCampo {
  existe(): boolean
  ler(): Partial<EstadoInspecaoCampo> | null
  salvar(estado: EstadoInspecaoCampo): void
}
