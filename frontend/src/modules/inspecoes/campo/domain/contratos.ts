import type { EstadoInspecaoCampo } from './dados'

export interface RepositorioInspecaoCampo {
  existe(): boolean
  ler(): Partial<EstadoInspecaoCampo> | null
  listar(): Partial<EstadoInspecaoCampo>[]
  salvar(estado: EstadoInspecaoCampo): void
  arquivarEIniciar(anterior: EstadoInspecaoCampo, nova: EstadoInspecaoCampo): void
}
