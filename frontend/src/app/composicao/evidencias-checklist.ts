import { criarConsultaPreparada } from '../../modules/checklists/execucao/infrastructure/continuidade-arquivos'
import { continuidadeChecklist } from './execucao-checklist'
import { criarConsultaEvidencia } from '../../modules/checklists/execucao/application/consultar-evidencia'
import { evidenciasHttp } from '../../modules/checklists/execucao/infrastructure/evidencias-http'
export const consultarEvidencia = criarConsultaEvidencia(
  criarConsultaPreparada(continuidadeChecklist.arquivoLocal, evidenciasHttp),
)
