import type {
  NaoConformidade,
  SituacaoNaoConformidade,
  CriticidadeNaoConformidade,
} from '../../domain/dados'

export type NcDto = {
  id: string
  descricao: string
  criticidade: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  situacao: 'OPEN' | 'ASSIGNED' | 'IN_PROGRESS' | 'AWAITING_REVIEW' | 'COMPLETED' | 'CANCELLED'
  versao: number
  responsavel_id: string | null
  prazo_conclusao_em: string | null
  cycleId: string | null
  orderId: string
  equipmentId: string
  fleetNumber: string
  equipmentName: string
  itemDescription: string
  componentName: string
  defectTypeName: string
  responsibleName: string | null
  actionDescription: string | null
  executorId: string | null
  history?:
    | { id: string; actorName: string; action: string; observation: string; occurredAt: string }[]
    | null
}
const estados: Record<NcDto['situacao'], SituacaoNaoConformidade> = {
  OPEN: 'NOVA',
  ASSIGNED: 'ATRIBUIDA',
  IN_PROGRESS: 'EM_TRATAMENTO',
  AWAITING_REVIEW: 'AGUARDANDO_VERIFICACAO',
  COMPLETED: 'RESOLVIDA',
  CANCELLED: 'CANCELADA',
}
const criticidades: Record<NcDto['criticidade'], CriticidadeNaoConformidade> = {
  LOW: 'BAIXA',
  MEDIUM: 'MEDIA',
  HIGH: 'ALTA',
  CRITICAL: 'CRITICA',
}
export function converterNaoConformidade(item: NcDto): NaoConformidade {
  return {
    id: item.id,
    codigo: item.id,
    inspecaoCodigo: item.orderId,
    equipamentoId: item.equipmentId,
    frota: item.fleetNumber,
    equipamento: item.equipmentName,
    item: item.itemDescription,
    componente: item.componentName,
    tipoDefeito: item.defectTypeName,
    descricao: item.descricao,
    criticidade: criticidades[item.criticidade],
    responsavel: item.responsibleName ?? '',
    prazo: item.prazo_conclusao_em ?? '',
    situacao: estados[item.situacao],
    evidenciaOrigem: 'Consultar inspeção de origem',
    acaoCorretiva: item.actionDescription ?? '',
    evidenciaPosterior: '',
    verificacaoExigida: true,
    correcaoVerificada: item.situacao === 'COMPLETED',
    podeImpedirUso:
      ['HIGH', 'CRITICAL'].includes(item.criticidade) &&
      !['COMPLETED', 'CANCELLED'].includes(item.situacao),
    encaminhadaAutoridade: false,
    historico: (item.history ?? []).map((evento) => ({
      id: evento.id,
      quando: new Intl.DateTimeFormat('pt-BR', {
        timeZone: 'America/Recife',
        dateStyle: 'short',
        timeStyle: 'short',
      }).format(new Date(evento.occurredAt)),
      ator: evento.actorName,
      evento: `${evento.action}: ${evento.observation}`,
    })),
    central: {
      versao: item.versao,
      cycleId: item.cycleId,
      executorId: item.executorId,
      responsavelId: item.responsavel_id,
      ordemId: item.orderId,
    },
  }
}
