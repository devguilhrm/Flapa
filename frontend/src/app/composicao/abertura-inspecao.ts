import { criarInicioAvulso } from '../../modules/inspecoes/campo/application/iniciar-avulsa'
import { iniciarAvulsaHttp } from '../../modules/inspecoes/campo/infrastructure/abertura-http'
import { aberturaPendenteLocal } from '../../modules/inspecoes/campo/infrastructure/abertura-pendente'
import { chaveContextual } from '../../lib/contexto-local'
const abertura = criarInicioAvulso(iniciarAvulsaHttp, aberturaPendenteLocal, () =>
  chaveContextual('abertura-avulsa:v1'),
)
export const iniciarInspecaoAvulsa = abertura.iniciar
export const consultarAberturaPendente = abertura.pendente
export const corrigirAberturaPendente = abertura.corrigir
