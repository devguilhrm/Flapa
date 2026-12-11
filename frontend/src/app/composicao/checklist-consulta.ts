import { criarConsultaInspecaoRascunho } from '../../modules/checklists/execucao/application/consultar-rascunho'
import { repositorioInspecoesRascunhoHttp } from '../../modules/checklists/execucao/infrastructure/api/repositorio-inspecoes-http'
export const consultarInspecaoRascunhoChecklist = criarConsultaInspecaoRascunho(
  repositorioInspecoesRascunhoHttp,
)
