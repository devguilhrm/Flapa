import type { GrupoChecklist, RespostaChecklist } from '../../preenchimento/domain/dados'

export type DadosExecucaoChecklist = {
  continuidade?: {
    local: boolean
    pendentes: number
    versaoCentral: number
    conflito: boolean
    fila?: Pick<import('./continuidade').OperacaoContinuidade, 'id' | 'tipo' | 'estado'>[]
  }
  revisoes?: import('./revisoes').RevisaoInspecao[]
  anomaliasExistentes?: import('./conclusao').AnomaliaConclusao[]
  configuracaoMedidores?: import('../../../equipamentos/api/domain').ConfiguracaoMedidores
  preparacao?: import('./preparacao').PreparacaoInspecao
  inspecao: {
    equipamentoId?: string
    id: string
    codigo: string
    equipamento: string
    categoria: string
    inspetor: string
  }
  revisao: {
    id: string
    numero: number
    status: 'RASCUNHO' | 'SELADA' | 'CANCELADA'
    versaoLock: number
    podeEditar: boolean
    podeRetificar?: boolean
    historica?: boolean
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
