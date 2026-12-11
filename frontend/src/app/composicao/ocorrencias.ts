import { criarOcorrencias } from '../../modules/inspecoes/ocorrencias/application/gerenciar'
import { criarRegistroHistoricoOcorrencias } from '../../modules/inspecoes/ocorrencias/application/registrar-historico'
import { repositorioOcorrenciasLocal } from '../../modules/inspecoes/ocorrencias/infrastructure/repositorio-local'
import { cadastroEquipamentos } from './equipamentos'
import { historicoOperacional } from './historico'
export const ocorrenciasService = criarOcorrencias(
  repositorioOcorrenciasLocal,
  criarRegistroHistoricoOcorrencias(
    () => cadastroEquipamentos.listar(),
    (itens) => historicoOperacional.registrar(itens),
  ),
)
export type {
  AtualizacaoTratamento,
  CriticidadeNaoConformidade,
  NaoConformidade,
  SituacaoNaoConformidade,
} from '../../modules/inspecoes/ocorrencias/domain/dados'
