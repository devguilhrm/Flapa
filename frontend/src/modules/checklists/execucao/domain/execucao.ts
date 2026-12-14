import type { RespostaChecklist } from '../../preenchimento/domain/dados'
import type { DadosExecucaoChecklist } from './dados'
export type RepositorioExecucaoChecklist<Arquivo> = {
  carregar(id: string, revisaoSelecionada?: string): Promise<DadosExecucaoChecklist>
  salvar(
    revisao: string,
    versao: number,
    respostas: Record<string, RespostaChecklist>,
  ): Promise<{ versaoLock: number }>
  enviarEvidencia(
    revisao: string,
    item: string,
    arquivo: Arquivo,
    versao: number,
    respostas: Record<string, RespostaChecklist>,
  ): Promise<{ id: string; nome: string; versaoLock: number; respostaId?: string }>
  removerEvidencia(
    revisao: string,
    evidencia: string,
    versao: number,
    motivo: string,
  ): Promise<{ versaoLock: number }>
}
