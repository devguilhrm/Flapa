import { criarCaixaAvisos } from '../../modules/notificacoes/caixa/application/consultar'
import { avisosHttp } from '../../modules/notificacoes/caixa/infrastructure/avisos-http'
import { sessaoOperacional } from './sessao'
export const caixaAvisos = criarCaixaAvisos(avisosHttp, () => sessaoOperacional.atual())
