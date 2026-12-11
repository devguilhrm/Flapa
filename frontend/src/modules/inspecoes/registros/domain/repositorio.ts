import type { Inspecao } from './dados'
export type RepositorioInspecoes = { listar(): Inspecao[]; salvar(itens: Inspecao[]): void }
