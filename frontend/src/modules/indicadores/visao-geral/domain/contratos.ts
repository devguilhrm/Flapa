import type { Equipamento } from '../../../equipamentos/cadastro/domain/dados'
import type {
  ModeloChecklist,
  RespostaChecklist,
} from '../../../checklists/preenchimento/domain/dados'
import type { Inspecao, InspecaoLista } from '../../../../models/inspecoesModel'
import type { EstadoInspecaoCampo } from '../../../inspecoes/campo/domain/dados'
import type { NaoConformidade } from '../../../inspecoes/ocorrencias/domain/dados'

export type FonteHome = {
  equipamentos(): Equipamento[]
  modelos(): ModeloChecklist[]
  demonstrativas(): InspecaoLista[]
  idsExemplo(): Set<string>
  inspecoes(): Inspecao[]
  ocorrencias(): NaoConformidade[]
  rascunhoInspecao(id: string): Record<string, RespostaChecklist> | null
  rascunhoChecklist(modelo: string, equipamento: string): Record<string, RespostaChecklist> | null
  campo(): EstadoInspecaoCampo | null
}
