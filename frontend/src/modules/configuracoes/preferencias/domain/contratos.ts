import type { PreferenciasAplicacao } from './dados'

export interface RepositorioPreferencias {
  ler(): Partial<PreferenciasAplicacao> | null
  salvar(preferencias: PreferenciasAplicacao): void
  remover(): void
}

export type RepositorioPreferenciasCentrais = {
  obter(signal?: AbortSignal): Promise<import('./dados').PreferenciasCentrais>
  salvar(
    expectedVersion: number,
    valores: { systemNotices: boolean; inspectionSummary: boolean },
  ): Promise<import('./dados').PreferenciasCentrais>
}
