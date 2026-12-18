import { criarRegistroPreparacao } from '../../modules/checklists/execucao/application/preparar'
import { continuidadeChecklist } from './execucao-checklist'
export { consultarLeiturasHttp as consultarLeiturasEquipamento } from '../../modules/checklists/execucao/infrastructure/leituras-http'

export const registrarPreparacao = criarRegistroPreparacao({
  registrar: continuidadeChecklist.registrarPreparacao,
})
