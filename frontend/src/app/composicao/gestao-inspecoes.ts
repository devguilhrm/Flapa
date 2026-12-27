import { criarTratamentoOcorrencias } from '../../modules/inspecoes/ocorrencias/application/tratar'
import { criarConsultaGestaoInspecoes } from '../../modules/inspecoes/registros/application/consultar'
import { ocorrenciasService } from './ocorrencias'
export const consultarGestao = criarConsultaGestaoInspecoes(() => new Date())
// Identidade demonstrativa preservada; a integração autenticada é uma feature separada.
export const tratamentoOcorrencias = criarTratamentoOcorrencias(
  ocorrenciasService,
  () => new Date(),
  () => 'Rafael Martins',
)

import { criarConsultaOcorrencias } from '../../modules/inspecoes/registros/application/consultar-ocorrencias'
import { consultarOcorrenciasHttp } from '../../modules/inspecoes/registros/infrastructure/ocorrencias-http'
import { sessaoOperacional } from './sessao'
export const consultarOcorrenciasCentrais = criarConsultaOcorrencias(consultarOcorrenciasHttp, () =>
  sessaoOperacional.atual(),
)
