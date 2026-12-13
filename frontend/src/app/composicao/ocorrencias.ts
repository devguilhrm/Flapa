import { criarOcorrencias } from '../../modules/inspecoes/ocorrencias/application/gerenciar'
import { criarRegistroHistoricoOcorrencias } from '../../modules/inspecoes/ocorrencias/application/registrar-historico'
import { repositorioOcorrenciasLocal } from '../../modules/inspecoes/ocorrencias/infrastructure/repositorio-local'
import { cadastroEquipamentos } from './equipamentos'
import { historicoOperacional } from './historico'
import { criarTratamentoCentral } from '../../modules/inspecoes/ocorrencias/application/tratar-central'
import { tratamentoHttp } from '../../modules/inspecoes/ocorrencias/infrastructure/tratamento-http'
import { sessaoOperacional } from './sessao'

export const ocorrenciasService = criarOcorrencias(
  repositorioOcorrenciasLocal,
  criarRegistroHistoricoOcorrencias(
    () => cadastroEquipamentos.listar(),
    (itens) => historicoOperacional.registrar(itens),
  ),
)
export const tratamentoCentral = criarTratamentoCentral(tratamentoHttp, () =>
  sessaoOperacional.atual(),
)
export type {
  AtualizacaoTratamento,
  CriticidadeNaoConformidade,
  NaoConformidade,
  SituacaoNaoConformidade,
} from '../../modules/inspecoes/ocorrencias/domain/dados'
