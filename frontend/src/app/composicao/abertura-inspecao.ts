import { criarInicioAvulso } from '../../modules/inspecoes/campo/application/iniciar-avulsa'
import { iniciarAvulsaHttp } from '../../modules/inspecoes/campo/infrastructure/abertura-http'
export const iniciarInspecaoAvulsa = criarInicioAvulso(iniciarAvulsaHttp)
