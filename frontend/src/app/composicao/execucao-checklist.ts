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
const http = criarExecucaoHttp((id, categoria) =>
  checklistService.buscarFormularioVersao(id, categoria),
)
export const execucaoChecklistService = criarExecucaoChecklist(local, http)
export type {
  DadosExecucaoChecklist,
  EstadoSalvamento,
} from '../../modules/checklists/execucao/domain/dados'
