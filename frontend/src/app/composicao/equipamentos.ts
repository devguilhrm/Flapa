import { criarCadastroEquipamentos } from '../../modules/equipamentos/cadastro/application/cadastro'
import { criarObservadorHistoricoEquipamentos } from '../../modules/equipamentos/cadastro/infrastructure/observador-historico'
import { repositorioEquipamentosLocal } from '../../modules/equipamentos/cadastro/infrastructure/repositorio-local'
import { historicoOperacional } from './historico'
export const cadastroEquipamentos = criarCadastroEquipamentos(
  repositorioEquipamentosLocal,
  criarObservadorHistoricoEquipamentos((observacoes) =>
    historicoOperacional.registrar(observacoes),
  ),
  () => crypto.randomUUID(),
  () => new Date(),
)
export { cadastroEquipamentos as servicoEquipamentos }
