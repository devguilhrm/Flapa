import { criarPersistenciaPreenchimento } from '../../modules/checklists/preenchimento/application/persistir'
import { execucaoChecklistService as execucaoPreenchimento } from './execucao-checklist'
import { checklistService as modelosPreenchimento } from './modelos-checklist'
export { execucaoPreenchimento, modelosPreenchimento }
export const persistenciaPreenchimento = criarPersistenciaPreenchimento({
  salvar: (id, versao, respostas) => execucaoPreenchimento.salvar(id, versao, respostas),
  salvarLocal: (modelo, equipamento, respostas) =>
    modelosPreenchimento.salvarRascunho(modelo, equipamento, respostas),
})
export { cadastroEquipamentos } from './equipamentos'
