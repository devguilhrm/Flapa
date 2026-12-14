import { criarConclusaoChecklist } from '../../modules/checklists/execucao/application/concluir'
import { conclusaoChecklistHttp } from '../../modules/checklists/execucao/infrastructure/conclusao-http'

export const concluirChecklist = criarConclusaoChecklist(conclusaoChecklistHttp)
export const consultarClassificacoesConclusao = conclusaoChecklistHttp.classificacoes
export const baixarDocumentoConclusao = conclusaoChecklistHttp.baixarDocumento
