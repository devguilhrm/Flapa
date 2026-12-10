export type SituacaoNaoConformidade =
  | 'NOVA'
  | 'ATRIBUIDA'
  | 'EM_TRATAMENTO'
  | 'AGUARDANDO_VERIFICACAO'
  | 'RESOLVIDA'
export type CriticidadeNaoConformidade = 'BAIXA' | 'MEDIA' | 'ALTA' | 'CRITICA'

type HistoricoNaoConformidade = { id: string; quando: string; ator: string; evento: string }
export type NaoConformidade = {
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
