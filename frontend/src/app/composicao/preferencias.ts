import { criarGerenciadorPreferencias } from '../../modules/configuracoes/preferencias/application/gerenciar'
import { repositorioPreferenciasLocal } from '../../modules/configuracoes/preferencias/infrastructure/repositorio-local'
export const preferenciasConfiguracao = criarGerenciadorPreferencias(repositorioPreferenciasLocal)
