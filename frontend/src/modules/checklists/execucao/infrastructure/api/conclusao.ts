import type { AnomaliaConclusao, ClassificacaoConclusao } from '../../domain/conclusao'

export type EstadoOrdemConclusaoDto = {
  status: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'
  version: number
}
export type RevisaoConclusaoDto = { status: 'DRAFT' | 'SEALED'; hash: string | null }
export type DocumentoConclusaoDto = { id: string; hash: string }
export type ProgramacaoConclusaoDto = {
  version: number
  status: 'RESERVED' | 'FULFILLED' | 'CANCELLED'
  orderId: string | null
}
export type ClassificacaoConclusaoDto = { id: string; name: string }

export function converterClassificacao(item: ClassificacaoConclusaoDto): ClassificacaoConclusao {
  return { id: item.id, nome: item.name }
}

export function converterAnomalia(item: AnomaliaConclusao) {
  return {
    id: item.id,
    itemId: item.itemId,
    componentId: item.componenteId,
    defectTypeId: item.tipoDefeitoId,
    severity: item.gravidade,
    description: item.descricao.trim(),
  }
}

export function hashDaRevisao(item: RevisaoConclusaoDto) {
  if (item.status !== 'SEALED' || !item.hash)
    throw new Error('A revisão ainda não possui um manifesto selado.')
  return item.hash
}
