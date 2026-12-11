import { criarCadastroEquipamentos } from '../../modules/equipamentos/cadastro/application/cadastro'
import { criarObservadorHistoricoEquipamentos } from '../../modules/equipamentos/cadastro/infrastructure/observador-historico'
import { repositorioEquipamentosLocal } from '../../modules/equipamentos/cadastro/infrastructure/repositorio-local'
import { historicoOperacional } from './historico'
import { criarCadastroCentral } from '../../modules/equipamentos/cadastro/application/cadastro-central'
import { repositorioCadastroHttp } from '../../modules/equipamentos/cadastro/infrastructure/cadastro-http'
import { sessaoOperacional } from './sessao'
export const cadastroCentralEquipamentos = criarCadastroCentral(
  repositorioCadastroHttp,
  sessaoOperacional.atual,
)
export const cadastroEquipamentos = criarCadastroEquipamentos(
  repositorioEquipamentosLocal,
  criarObservadorHistoricoEquipamentos((observacoes) =>
    historicoOperacional.registrar(observacoes),
  ),
  () => crypto.randomUUID(),
  () => new Date(),
)
export { cadastroEquipamentos as servicoEquipamentos }
