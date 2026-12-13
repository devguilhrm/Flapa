import type { NaoConformidade, ResponsavelTratamento } from './dados'

export type RepositorioTratamentoCentral = {
  listar(frenteId: string, signal?: AbortSignal): Promise<NaoConformidade[]>
  obter(id: string, signal?: AbortSignal): Promise<NaoConformidade>
  responsaveis(frenteId: string, signal?: AbortSignal): Promise<ResponsavelTratamento[]>
  atribuir(
    id: string,
    versao: number,
    responsavelId: string,
    prazo: string,
  ): Promise<NaoConformidade>
  submeter(id: string, versao: number, descricao: string, inicio: string): Promise<NaoConformidade>
  decidir(
    id: string,
    versao: number,
    cicloId: string,
    aprovada: boolean,
    observacao: string,
  ): Promise<NaoConformidade>
}
export type RepositorioOcorrencias = {
  ler(): NaoConformidade[]
  salvar(itens: NaoConformidade[]): void
}
export type RegistrarOcorrencias = (itens: NaoConformidade[]) => void
