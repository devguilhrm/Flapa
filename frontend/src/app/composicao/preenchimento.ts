import {
  modelosPreenchimento,
  execucaoPreenchimento,
} from '../../modules/checklists/preenchimento/infrastructure/compatibilidade'
import { criarPersistenciaPreenchimento } from '../../modules/checklists/preenchimento/application/persistir'
export { modelosPreenchimento, execucaoPreenchimento }
export const persistenciaPreenchimento = criarPersistenciaPreenchimento({
  salvar: (id, versao, respostas) => execucaoPreenchimento.salvar(id, versao, respostas),
  salvarLocal: (modelo, equipamento, respostas) =>
    modelosPreenchimento.salvarRascunho(modelo, equipamento, respostas),
})

export { cadastroEquipamentos } from '../composicao'
