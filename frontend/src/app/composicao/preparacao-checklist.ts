import { criarRegistroPreparacao } from '../../modules/checklists/execucao/application/preparar'
import { preparacaoHttp } from '../../modules/checklists/execucao/infrastructure/preparacao-http'
export { consultarLeiturasHttp as consultarLeiturasEquipamento } from '../../modules/checklists/execucao/infrastructure/leituras-http'

export const registrarPreparacao = criarRegistroPreparacao(preparacaoHttp)
