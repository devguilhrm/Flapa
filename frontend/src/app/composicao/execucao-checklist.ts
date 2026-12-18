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
import { prepararAplicacaoOffline } from '../../lib/aplicacao-offline'
import { sessaoOperacional } from './sessao'
const local = criarExecucaoLocal({
  inspecoes: () => inspecoesDemonstrativas,
  equipamento: (id) => cadastroEquipamentos.buscarPorId(id),
  modelo: (categoria) => checklistService.buscarModeloPorCategoria(categoria),
})
const continuidade = criarContinuidadeChecklist(
  criarExecucaoHttp(),
  continuidadeIndexedDb,
  continuidadeHttp,
  () => chaveContextual('continuidade'),
  () => crypto.randomUUID(),
)
export const continuidadeChecklist = {
  ...continuidade,
  async preparar(ordem: string) {
    const contexto = chaveContextual('continuidade')
    const verificar = () => {
      if (contexto !== chaveContextual('continuidade'))
        throw new Error('O contexto mudou durante a preparação. Retome no contexto correto.')
    }
    if (sessaoOperacional.atual()?.offline) {
      const identidade = await sessaoOperacional.consultar()
      if (!identidade || identidade.offline)
        throw new Error('Reconecte e revalide o contexto para preparar a execução.')
    }
    verificar()
    await prepararAplicacaoOffline()
    verificar()
    const resultado = await continuidade.preparar(ordem)
    verificar()
    sessaoOperacional.prepararOffline()
    return resultado
  },
}
const http = continuidadeChecklist.operacional
export const execucaoChecklistService = criarExecucaoChecklist(local, http)
export type {
  DadosExecucaoChecklist,
  EstadoSalvamento,
} from '../../modules/checklists/execucao/domain/dados'

export { exportarExecucaoPreparada } from '../../modules/checklists/execucao/infrastructure/continuidade-arquivos'
