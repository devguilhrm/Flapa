import { criarContinuidadeChecklist } from '../../modules/checklists/execucao/application/continuar'
import { continuidadeIndexedDb } from '../../modules/checklists/execucao/infrastructure/continuidade-indexeddb'
import { continuidadeHttp } from '../../modules/checklists/execucao/infrastructure/continuidade-http'
import { chaveContextual } from '../../lib/contexto-local'
import { criarExecucaoChecklist } from '../../modules/checklists/execucao/application/executar'
import { criarExecucaoHttp } from '../../modules/checklists/execucao/infrastructure/execucao-http'
import { criarExecucaoLocal } from '../../modules/checklists/execucao/infrastructure/execucao-local'
import { inspecoesDemonstrativas } from '../../modules/inspecoes/registros/infrastructure/exemplos'
import { cadastroEquipamentos } from './equipamentos'
import { checklistService } from './modelos-checklist'
const local = criarExecucaoLocal({
  inspecoes: () => inspecoesDemonstrativas,
  equipamento: (id) => cadastroEquipamentos.buscarPorId(id),
  modelo: (categoria) => checklistService.buscarModeloPorCategoria(categoria),
})
export const continuidadeChecklist = criarContinuidadeChecklist(
  criarExecucaoHttp(),
  continuidadeIndexedDb,
  continuidadeHttp,
  () => chaveContextual('continuidade'),
  () => crypto.randomUUID(),
)
const http = continuidadeChecklist.operacional
export const execucaoChecklistService = criarExecucaoChecklist(local, http)
export type {
  DadosExecucaoChecklist,
  EstadoSalvamento,
} from '../../modules/checklists/execucao/domain/dados'

export { exportarExecucaoPreparada } from '../../modules/checklists/execucao/infrastructure/continuidade-arquivos'
