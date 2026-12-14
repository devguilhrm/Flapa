import { criarRegistroPreparacao } from '../../modules/checklists/execucao/application/preparar'
import { preparacaoHttp } from '../../modules/checklists/execucao/infrastructure/preparacao-http'
export const registrarPreparacao = criarRegistroPreparacao(preparacaoHttp)
