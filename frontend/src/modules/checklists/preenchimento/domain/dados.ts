export type CondicaoResposta = 'CONFORME' | 'NAO_CONFORME' | 'NAO_APLICAVEL'

export type ItemChecklist = {
  id: string
  grupo_id: string
  codigo: string
  descricao: string
  instrucao: string
  obrigatorio: boolean
  permiteNa: boolean
  exigeObservacaoNc: boolean
  exigeEvidenciaNc: boolean
}

export type GrupoChecklist = {
  id: string
  titulo: string
  itens: ItemChecklist[]
}

export type ModeloChecklist = {
  id: string
  nome: string
  tipo: string
  categoria: string
  versao: number
  status: 'PUBLICADO' | 'RASCUNHO'
  grupos: GrupoChecklist[]
}

export type RespostaChecklist = {
  id?: string
  respondidaEm?: string
  condicao?: CondicaoResposta
  observacao: string
  evidenciaNome?: string
  evidenciaIds?: string[]
  evidencias?: { id: string; nome: string }[]
}
