import { criarInspecoes } from '../../modules/inspecoes/registros/application/gerenciar'
import { inspecoes } from '../../modules/inspecoes/registros/infrastructure/exemplos'
import { criarRepositorioInspecoesExemplo } from '../../modules/inspecoes/registros/infrastructure/repositorio-exemplo'
import { criarConsultaInspecoesCentral } from '../../modules/inspecoes/registros/application/consultar-central'
import {
  cancelarOrdemHttp,
  consultaInspecoesHttp,
} from '../../modules/inspecoes/registros/infrastructure/consulta-http'
import { sessaoOperacional } from './sessao'

export const cancelarOrdemCentral = cancelarOrdemHttp

export const inspecoesService = criarInspecoes(criarRepositorioInspecoesExemplo(inspecoes))

export const consultarInspecoesCentrais = criarConsultaInspecoesCentral(consultaInspecoesHttp, () =>
  sessaoOperacional.atual(),
)
