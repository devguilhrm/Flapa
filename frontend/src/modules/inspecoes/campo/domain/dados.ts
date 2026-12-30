import type { AnexoCampo } from './anexos'

export type EtapaInspecao =
  | 'selecao'
  | 'preparo'
  | 'checklist'
  | 'ocorrencia'
  | 'revisao'
  | 'conclusao'
export type CondicaoCampo = 'conforme' | 'nao-conforme' | 'na'

export type ItemCampo = { numero: number; titulo: string; instrucao: string }
export type GrupoCampo = { id: string; titulo: string; itens: ItemCampo[] }

export type EstadoInspecaoCampo = {
  autor?: { id: string; nome: string }
  id?: string
  codigo?: string
  etapa: EtapaInspecao
  equipamentoId: string
  frente: string
  horimetro: string
  respostas: Record<number, CondicaoCampo>
  ocorrencias: Record<number, { descricao: string; anexos: AnexoCampo[] }>
  itemOcorrencia: number
  confirmadoEm?: string
  iniciadaEm?: string
}

export type EquipamentoCampo = {
  id: string
  categoria: string
  nome: string
  frente: string
  disponivel: boolean
}
export type DefinicaoCampo = { grupos: GrupoCampo[]; equipamentos: readonly EquipamentoCampo[] }
