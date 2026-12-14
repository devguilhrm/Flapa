import { criarRetificacao } from '../../modules/checklists/execucao/application/retificar'
import { criarConsultaDocumentoRevisao } from '../../modules/checklists/execucao/application/consultar-documento'
import { retificacoesHttp } from '../../modules/checklists/execucao/infrastructure/retificacoes-http'
import { conclusaoChecklistHttp } from '../../modules/checklists/execucao/infrastructure/conclusao-http'

export const retificarChecklist = criarRetificacao(retificacoesHttp)
export const consultarDocumentoRevisao = criarConsultaDocumentoRevisao(conclusaoChecklistHttp)
