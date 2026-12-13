import type { Equipamento } from '../../../equipamentos/api/domain'
import type {
  CriticidadeNaoConformidade,
  SituacaoNaoConformidade,
} from '../../ocorrencias/domain/dados'
import type { Inspecao, InspecaoLista, SituacaoInspecao } from './dados'

export type FiltroInspecao = 'TODAS' | Exclude<SituacaoInspecao, 'RASCUNHO'>
export type AbaInspecoes = 'inspecoes' | 'nao-conformidades' | 'ultimas-ocorrencias'
export type InspecaoApresentacao = InspecaoLista & {
  equipamento?: Equipamento
}

export const rotulosSituacao: Record<SituacaoInspecao, string> = {
  EM_ABERTO: 'Em aberto',
  RASCUNHO: 'Rascunho',
  EM_ANDAMENTO: 'Em andamento',
  AGUARDANDO_VALIDACAO: 'Aguardando validação',
  CONCLUIDA: 'Concluída',
  CANCELADA: 'Cancelada',
}

export const rotulosNaoConformidade: Record<SituacaoNaoConformidade, string> = {
  CANCELADA: 'Cancelada',
  NOVA: 'Nova',
  ATRIBUIDA: 'Atribuída',
  EM_TRATAMENTO: 'Em tratamento',
  AGUARDANDO_VERIFICACAO: 'Aguardando verificação',
  RESOLVIDA: 'Resolvida',
}

export const rotulosCriticidade: Record<CriticidadeNaoConformidade, string> = {
  BAIXA: 'Baixa',
  MEDIA: 'Média',
  ALTA: 'Alta',
  CRITICA: 'Crítica',
}

export function lerAbaParametro(valor: string | null): AbaInspecoes {
  if (valor === 'nao-conformidades' || valor === 'ultimas-ocorrencias') return valor
  return 'inspecoes'
}

export function lerFiltroInspecao(valor: string | null): FiltroInspecao {
  switch (valor) {
    case 'EM_ABERTO':
    case 'EM_ANDAMENTO':
    case 'AGUARDANDO_VALIDACAO':
    case 'CONCLUIDA':
    case 'CANCELADA':
      return valor
    default:
      return 'TODAS'
  }
}

function formatarDataInspecao(data: string): string {
  const dataConvertida = new Date(data)
  return Number.isNaN(dataConvertida.getTime()) ? data : dataConvertida.toLocaleString('pt-BR')
}

export function interpretarDataTexto(texto: string | undefined, agora: Date): Date | null {
  if (!texto) return null
  const limpo = texto.trim().toLocaleLowerCase('pt-BR')
  if (limpo.startsWith('hoje')) {
    return new Date(agora.getFullYear(), agora.getMonth(), agora.getDate())
  }
  if (limpo.startsWith('ontem')) {
    return new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - 1)
  }
  const br = limpo.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/)
  if (br) {
    return new Date(Number(br[3]), Number(br[2]) - 1, Number(br[1]))
  }
  const iso = limpo.match(/(\d{4})-(\d{2})-(\d{2})/)
  if (iso) {
    return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]))
  }
  return null
}

export function interpretarDataInput(valor: string): Date | null {
  const partes = valor.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!partes) return null
  return new Date(Number(partes[1]), Number(partes[2]) - 1, Number(partes[3]))
}

export function adaptarInspecaoDoServico(inspecao: Inspecao): InspecaoLista {
  const situacao: SituacaoInspecao =
    inspecao.status === 'CANCELADA'
      ? 'CANCELADA'
      : inspecao.status === 'EM_ANDAMENTO'
        ? 'EM_ANDAMENTO'
        : inspecao.resultado === 'PENDENTE'
          ? 'AGUARDANDO_VALIDACAO'
          : 'CONCLUIDA'

  const revisao = inspecao.revisao_atual

  return {
    id: inspecao.id,
    codigo: inspecao.codigo,
    equipamento_id: inspecao.equipamento_id,
    titulo: inspecao.modeloChecklist,
    responsavel: inspecao.inspetor,
    iniciadaEm: revisao ? formatarDataInspecao(revisao.iniciada_em_dispositivo) : 'Não disponível',
    situacao,
    progresso: situacao === 'EM_ANDAMENTO' ? 0 : 100,
  }
}
