import type { PreferenciasAplicacao } from './dados'

export interface RepositorioPreferencias {
  ler(): Partial<PreferenciasAplicacao> | null
  salvar(preferencias: PreferenciasAplicacao): void
  remover(): void
}
