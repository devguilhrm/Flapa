import type { DadosExecucaoChecklist } from './dados'
import type { RespostaChecklist } from '../../preenchimento/domain/dados'
import type { PedidoPreparacao, RepositorioPreparacao } from './preparacao'

export type ArquivoPreparado = { id: string; nome: string; tipo: string; conteudo: ArrayBuffer }
type BaseOperacao = {
  id: string
  revisaoId: string
  versaoBase: number
  estado: 'PENDING' | 'SENDING' | 'ACKNOWLEDGED' | 'CONFLICT' | 'REJECTED' | 'ARCHIVED'
  recibo?: string
}
export type OperacaoContinuidade = BaseOperacao &
  (
    | { tipo: 'RESPOSTAS'; respostas: Record<string, RespostaChecklist> }
    | { tipo: 'FOTO'; itemId: string; arquivoId: string }
    | { tipo: 'PREPARACAO'; pedido: PedidoPreparacao }
  )
export type ExecucaoPreparada = {
  chave: string
  escopo: string
  indiceRevisao: string
  dispositivoId: string
  modo: 'LOCAL' | 'CENTRAL'
  versaoCentral: number
  dados: DadosExecucaoChecklist
  operacoes: OperacaoContinuidade[]
  arquivos: ArquivoPreparado[]
}
export type RepositorioContinuidade = {
  dispositivo(escopo: string, gerar: () => string): Promise<string>
  exclusivo<T>(chave: string, executar: () => Promise<T>): Promise<T>
  porOrdem(chave: string): Promise<ExecucaoPreparada | undefined>
  porRevisao(indice: string): Promise<ExecucaoPreparada | undefined>
  porEvidencia(indice: string): Promise<ExecucaoPreparada | undefined>
  atualizar(
    chave: string,
    alterar: (atual: ExecucaoPreparada | undefined) => ExecucaoPreparada,
  ): Promise<ExecucaoPreparada>
}
export type TransporteContinuidade<Arquivo = unknown> = RepositorioPreparacao & {
  registrarDispositivo(id: string): Promise<void>
  lerArquivo(id: string, arquivo: Arquivo): Promise<ArquivoPreparado>
  baixarArquivo(id: string, nome: string): Promise<ArquivoPreparado>
  aplicar(
    dispositivo: string,
    operacao: OperacaoContinuidade,
    dependencia?: string,
    arquivo?: ArquivoPreparado,
  ): Promise<{
    estado: 'APPLIED' | 'CONFLICT' | 'REJECTED'
    versao?: number
    recibo: string
  }>
}
