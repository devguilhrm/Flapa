import type { NaoConformidade } from './dados'
export type RepositorioOcorrencias = {
  ler(): NaoConformidade[]
  salvar(itens: NaoConformidade[]): void
}
export type RegistrarOcorrencias = (itens: NaoConformidade[]) => void
