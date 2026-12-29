import type { Inspecao } from './dados'
export type RepositorioInspecoes = { listar(): Inspecao[]; salvar(itens: Inspecao[]): void }

export type RegistroRemovido = { tipo: 'inspecao' | 'nao-conformidade'; id: string }
export type RepositorioRegistrosRemovidos = {
  listar(): RegistroRemovido[]
  salvar(itens: RegistroRemovido[]): void
}
