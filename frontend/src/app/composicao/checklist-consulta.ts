import { criarConsultaInspecaoRascunho } from '../../modules/checklists/execucao/application/consultar-rascunho'
import { repositorioInspecoesRascunhoHttp } from '../../modules/checklists/execucao/infrastructure/api/repositorio-inspecoes-http'
import { sessaoOperacional } from './sessao'
export const consultarInspecaoRascunhoChecklist = criarConsultaInspecaoRascunho(
  repositorioInspecoesRascunhoHttp,
  () => sessaoOperacional.atual()?.frenteId,
)
