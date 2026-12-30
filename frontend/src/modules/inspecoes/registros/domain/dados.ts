import type { Equipamento } from '../../../equipamentos/api/domain'

export type ConsultaInspecoesCentral = {
  equipamentos: Equipamento[]
  inspecoes: InspecaoLista[]
}

/** Estados e dados usados pela lista de inspeções da interface. */
export type SituacaoInspecao =
  | 'EM_ABERTO'
  | 'RASCUNHO'
  | 'EM_ANDAMENTO'
  | 'AGUARDANDO_VALIDACAO'
  | 'CONCLUIDA'
  | 'CANCELADA'

export type InspecaoLista = {
  id: string
  codigo: string
  equipamento_id: string
  titulo: string
  responsavel: string
  iniciadaEm: string
  situacao: SituacaoInspecao
  progresso: number
  equipamento?: Equipamento
  origem?: 'CAMPO_DEMO'
  versaoOrdem?: number
  revisaoCorrente?: { id: string; numero: number; versao: number; situacao: 'DRAFT' | 'SEALED' }
  motivoCancelamento?: string | null
}

/** Estados aceitos pelo serviço e pelo fluxo de inspeções do domínio. */
export type StatusInspecao = 'EM_ANDAMENTO' | 'CONCLUIDA' | 'CANCELADA'
export type ResultadoInspecao = 'APROVADA' | 'REPROVADA' | 'PENDENTE'

export type Inspecao = {
  id: string
  codigo: string
  equipamento_id: string
  revisao_atual: ResumoRevisaoInspecao | null
  modeloChecklistId: string
  inspetorId: string
  frota: string
  equipamento: string
  categoria: string
  modeloChecklist: string
  inspetor: string
  dataInicio: string
  dataFim: string | null
  horimetro: number | null
  quilometragem: number | null
  status: StatusInspecao
  resultado: ResultadoInspecao
  liberadoParaUso: boolean | null
  assinatura: string | null
}

export type ResumoRevisaoInspecao = {
  id: string
  inspecao_id: string
  numero: number
  versao_checklist_id: string
  inspetor_id: string
  frente_id: string | null
  status: 'RASCUNHO' | 'SELADA' | 'CANCELADA'
  versao_lock: number
  snapshot_cadastro: Record<string, unknown>
  iniciada_em_dispositivo: string
  finalizada_em_dispositivo: string | null
  recebida_em: string | null
  selada_em: string | null
  horimetro: string | null
  quilometragem: string | null
  local_descricao: string
  observacao: string
  criado_em: string
}

export type ItemPendenteInspecao = {
  item_id: string
  codigo: string
}

export type PendenciasInspecao = {
  itens_sem_resposta: ItemPendenteInspecao[]
  itens_sem_observacao: ItemPendenteInspecao[]
  itens_sem_evidencia: ItemPendenteInspecao[]
}

export type EvidencaResposta = {
  id: string
  resposta_id: string
  nome: string
  status: string
}
