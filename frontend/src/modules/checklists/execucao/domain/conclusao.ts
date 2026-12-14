export type GravidadeAnomalia = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'

export type AnomaliaConclusao = {
  id: string
  itemId: string
  componenteId: string
  tipoDefeitoId: string
  gravidade: GravidadeAnomalia | ''
  descricao: string
  existente?: boolean
}

export type PedidoConclusao = {
  ordemId: string
  revisaoId: string
  versaoBase: number
  selada: boolean
  anomalias: AnomaliaConclusao[]
  intencao: string
  programacaoId?: string
}

export type DocumentoConclusao = { id: string; hash: string }
export type ClassificacaoConclusao = { id: string; nome: string }
