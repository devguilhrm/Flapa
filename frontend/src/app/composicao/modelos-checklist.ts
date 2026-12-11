import { criarConsultaModelos } from '../../modules/checklists/preenchimento/application/consultar-modelos'
import { definicoesChecklistHttp } from '../../modules/checklists/preenchimento/infrastructure/definicoes-http'
import { modelosChecklist } from '../../modules/checklists/preenchimento/infrastructure/modelos-exemplo'
import { rascunhosChecklistLocal } from '../../modules/checklists/preenchimento/infrastructure/rascunhos-local'
export const checklistService = criarConsultaModelos(
  () => modelosChecklist,
  rascunhosChecklistLocal,
  definicoesChecklistHttp,
)
