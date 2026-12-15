import { criarTratamentoOcorrencias } from '../../modules/inspecoes/ocorrencias/application/tratar'
import { criarConsultaGestaoInspecoes } from '../../modules/inspecoes/registros/application/consultar'
import { criarRemocaoDaConsulta } from '../../modules/inspecoes/registros/application/remover'
import { registrosRemovidosLocal } from '../../modules/inspecoes/registros/infrastructure/registros-removidos-local'
import { ocorrenciasService } from './ocorrencias'
export const consultarGestao = criarConsultaGestaoInspecoes(() => new Date())
export const remocaoDaConsulta = criarRemocaoDaConsulta(registrosRemovidosLocal)
// Identidade demonstrativa preservada; a integração autenticada é uma feature separada.
export const tratamentoOcorrencias = criarTratamentoOcorrencias(
  ocorrenciasService,
  () => new Date(),
  () => 'Rafael Martins',
)
