import { criarHistorico } from '../../modules/indicadores/historico/application/consultar'
import { repositorioHistoricoLocal } from '../../modules/indicadores/historico/infrastructure/repositorio-local'
export const historicoOperacional = criarHistorico(repositorioHistoricoLocal)
