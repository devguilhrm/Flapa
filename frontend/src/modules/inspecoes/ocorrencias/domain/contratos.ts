import type { CandidataReinspecao, NaoConformidade, ResponsavelTratamento } from './dados'

export type ConsultaTratamento = {
  responsibleId?: string
  q?: string
  status?: 'OPEN' | 'ASSIGNED' | 'IN_PROGRESS' | 'AWAITING_REVIEW' | 'COMPLETED' | 'CANCELLED'
  equipmentId?: string
  severity?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  from?: string
  to?: string
}

export type RepositorioTratamentoCentral<Arquivo = unknown> = {
  candidatas(id: string, signal?: AbortSignal): Promise<CandidataReinspecao[]>
  vincular(id: string, versao: number, revisaoId: string): Promise<NaoConformidade>
  evidencia(
    id: string,
    evidenciaId: string,
    signal?: AbortSignal,
  ): Promise<{ conteudo: ArrayBuffer; tipo: string }>
  listar(
    frenteId: string,
    signal?: AbortSignal,
    consulta?: ConsultaTratamento,
  ): Promise<NaoConformidade[]>
  obter(id: string, signal?: AbortSignal): Promise<NaoConformidade>
  responsaveis(frenteId: string, signal?: AbortSignal): Promise<ResponsavelTratamento[]>
  atribuir(
    id: string,
    versao: number,
    responsavelId: string,
    prazo: string,
  ): Promise<NaoConformidade>
  submeter(
    id: string,
    versao: number,
    descricao: string,
    inicio: string,
    justificativa?: string,
    arquivo?: Arquivo,
  ): Promise<NaoConformidade>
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
