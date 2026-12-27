import { criarGerenciadorPreferencias } from '../../modules/configuracoes/preferencias/application/gerenciar'
import { repositorioPreferenciasLocal } from '../../modules/configuracoes/preferencias/infrastructure/repositorio-local'
export const preferenciasConfiguracao = criarGerenciadorPreferencias(repositorioPreferenciasLocal)

import { criarPreferenciasCentrais } from '../../modules/configuracoes/preferencias/application/avisos'
import { preferenciasHttp } from '../../modules/configuracoes/preferencias/infrastructure/preferencias-http'
export const preferenciasCentrais = criarPreferenciasCentrais(preferenciasHttp)
