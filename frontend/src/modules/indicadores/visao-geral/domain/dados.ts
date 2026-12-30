import type { Equipamento } from '../../../equipamentos/api/domain'
import type { NaoConformidade } from '../../../inspecoes/api/domain'
import type { ResultadoInspecao, SituacaoInspecao } from '../../../inspecoes/api/domain'

export type RegistroHome = {
  origem?: 'CAMPO_DEMO'
  id: string
  codigo: string
  equipamento_id: string
  frota: string
  categoria: string
  frente: string
  modelo: string
  responsavel: string
  situacao: SituacaoInspecao
  inicio?: Date
  conclusao?: Date
  progresso: number
  pendencias?: number
  destino: string
  respostasConcluidas: { conforme: number; nc: number }
  resultado?: ResultadoInspecao
  exemplo?: boolean
}

export type DadosHome = {
  registros: RegistroHome[]
  equipamentos: Equipamento[]
  ocorrencias: Array<
    NaoConformidade & { categoria: string | undefined; frente: string; prazoData?: Date }
  >
}
