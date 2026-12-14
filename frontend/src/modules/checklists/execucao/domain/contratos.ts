import type { AnomaliaConclusao, ClassificacaoConclusao, DocumentoConclusao } from './conclusao'

export interface RepositorioModoChecklist {
  ler(): boolean
  salvar(modoLocal: boolean): void
}

export interface RepositorioInspecoesRascunho {
  listar(frenteId: string): Promise<Array<{ id: string; statusRevisao: string | null }>>
}
export interface RepositorioConclusaoChecklist {
  consultarOrdem(
    id: string,
  ): Promise<{ status: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'; versao: number }>
  consultarHash(revisaoId: string): Promise<string>
  selar(revisaoId: string, versao: number, anomalias: AnomaliaConclusao[]): Promise<string>
  confirmar(revisaoId: string, hash: string, intencao: string): Promise<void>
  concluir(ordemId: string, versao: number): Promise<void>
  emitirDocumento(revisaoId: string, signal?: AbortSignal): Promise<DocumentoConclusao>
  atender(programacaoId: string, ordemId: string): Promise<void>
  classificacoes(
    signal?: AbortSignal,
  ): Promise<{ componentes: ClassificacaoConclusao[]; defeitos: ClassificacaoConclusao[] }>
  baixarDocumento(id: string, signal?: AbortSignal): Promise<Uint8Array>
}
