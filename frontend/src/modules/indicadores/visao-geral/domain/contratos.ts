import type { ModeloChecklist, RespostaChecklist } from '../../../checklists/api/domain'
import type { Equipamento } from '../../../equipamentos/api/domain'
import type { DefinicaoCampo, EstadoInspecaoCampo } from '../../../inspecoes/api/domain'
import type { NaoConformidade } from '../../../inspecoes/api/domain'
import type { Inspecao, InspecaoLista } from '../../../inspecoes/api/domain'

export type FonteHome = {
  equipamentos(): Equipamento[]
  modelos(): ModeloChecklist[]
  demonstrativas(): InspecaoLista[]
  idsExemplo(): Set<string>
  inspecoes(): Inspecao[]
  ocorrencias(): NaoConformidade[]
  rascunhoInspecao(id: string): Record<string, RespostaChecklist> | null
  rascunhoChecklist(modelo: string, equipamento: string): Record<string, RespostaChecklist> | null
  definicaoCampo(): DefinicaoCampo
  campo(): EstadoInspecaoCampo | null
}
