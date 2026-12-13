export type InspecaoPanorama = {
  id: string
  codigo: string
  frota: string
  responsavel: string
  frente: string
  situacao:
    | 'EM_ABERTO'
    | 'RASCUNHO'
    | 'EM_ANDAMENTO'
    | 'AGUARDANDO_VALIDACAO'
    | 'CONCLUIDA'
    | 'CANCELADA'
  inicio?: Date
  conclusao?: Date
  exemplo?: boolean
}

export type AgendamentoPanorama = {
  id: string
  frota: string
  inspetor: string
  frente: string
  programadaPara: string
  situacao: 'PENDENTE' | 'ATENDIDA' | 'CANCELADA'
}

export type AvisoPanorama = {
  id: string
  tipo: 'AGENDADA' | 'EM_EXECUCAO' | 'FINALIZADA'
  frota: string
  tecnico: string
  quando?: Date
  frente: string
  exemplo: boolean
  codigo?: string
  validacaoPendente?: boolean
}

export interface FonteAgendaPanorama {
  listar(): AgendamentoPanorama[]
}
