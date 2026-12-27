export type CandidataReinspecao = {
  revisionId: string
  orderId: string
  inspectorName: string
  completedAt: string
}
export type ReinspecaoVinculada = CandidataReinspecao & {
  id: string
  result: string
  linkedAt: string
}
export type EvidenciaCorrecao = {
  id: string
  nome: string
  tipo: string
  hash: string
  recebidaEm: string
}
export type CicloCorrecao = {
  justificativa: string | null
  evidencias: EvidenciaCorrecao[]
  id: string
  numero: number
  inicio: string
  submissao: string | null
  encerramento: string | null
  acoes: {
    id: string
    executorId: string
    executor: string
    descricao: string
    inicio: string
    conclusao: string
  }[]
  decisao: {
    verificador: string
    resultado: 'APPROVED' | 'REJECTED'
    observacao: string
    instante: string
  } | null
}

export type SituacaoNaoConformidade =
  | 'NOVA'
  | 'ATRIBUIDA'
  | 'EM_TRATAMENTO'
  | 'AGUARDANDO_VERIFICACAO'
  | 'RESOLVIDA'
  | 'CANCELADA'
export type CriticidadeNaoConformidade = 'BAIXA' | 'MEDIA' | 'ALTA' | 'CRITICA'

export type ResponsavelTratamento = {
  id: string
  nome: string
}

type HistoricoNaoConformidade = { id: string; quando: string; ator: string; evento: string }
export type NaoConformidade = {
  central?: {
    versao: number
    cycleId: string | null
    executorId: string | null
    responsavelId: string | null
    revisaoOrigemId?: string
    revisaoAtualId?: string
    revisaoAtualSelada?: boolean
    ordemId: string
    reinspecoes?: ReinspecaoVinculada[]
    ciclos?: CicloCorrecao[]
  }
  id: string
  codigo: string
  inspecaoCodigo: string
  inspetorRelator?: string
  equipamentoId: string
  frota: string
  equipamento: string
  item: string
  componente: string
  tipoDefeito: string
  descricao: string
  criticidade: CriticidadeNaoConformidade
  responsavel: string
  prazo: string
  situacao: SituacaoNaoConformidade
  evidenciaOrigem: string
  acaoCorretiva: string
  evidenciaPosterior: string
  verificacaoExigida: boolean
  correcaoVerificada: boolean
  podeImpedirUso: boolean
  encaminhadaAutoridade: boolean
  historico: HistoricoNaoConformidade[]
}

export type AtualizacaoTratamento = Pick<
  NaoConformidade,
  | 'responsavel'
  | 'prazo'
  | 'situacao'
  | 'acaoCorretiva'
  | 'evidenciaPosterior'
  | 'correcaoVerificada'
>
