import { criarConsultaEvidencia } from '../../modules/checklists/execucao/application/consultar-evidencia'
import { evidenciasHttp } from '../../modules/checklists/execucao/infrastructure/evidencias-http'
export const consultarEvidencia = criarConsultaEvidencia(evidenciasHttp)
