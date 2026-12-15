import type { GrupoChecklist, RespostaChecklist } from '../../preenchimento/domain/dados'

export type DadosExecucaoChecklist = {
  inspecao: { id: string; codigo: string; equipamento: string; categoria: string; inspetor: string }
  revisao: {
    id: string
    numero: number
    status: 'RASCUNHO' | 'SELADA' | 'CANCELADA'
    versaoLock: number
    podeEditar: boolean
  }
  checklist: { id: string; nome: string; tipo: string; versao: number; grupos: GrupoChecklist[] }
  respostas: Record<string, RespostaChecklist>
  pendencias: Record<string, string[]>
}

export type EstadoSalvamento =
  | 'Salvando'
  | 'Salvo'
  | 'Falha ao salvar'
  | 'Conflito de versão'
  | 'Alterações pendentes'
