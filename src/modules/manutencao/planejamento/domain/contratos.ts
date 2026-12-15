import type { OrdemManutencao, RegistroConfiabilidade } from './dados'

export type RepositorioOrdens = {
  listar(): OrdemManutencao[]
  salvar(ordens: OrdemManutencao[]): void
}

export type FonteConfiabilidade = { listar(): RegistroConfiabilidade[] }
