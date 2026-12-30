import { criarTratamentoOcorrencias } from '../../modules/inspecoes/ocorrencias/application/tratar'
import { criarConsultaGestaoInspecoes } from '../../modules/inspecoes/registros/application/consultar'
import { criarRemocaoDaConsulta } from '../../modules/inspecoes/registros/application/remover'
import { criarRegistrosRemovidosDaSessao } from '../../modules/inspecoes/registros/infrastructure/registros-removidos-local'
import { ocorrenciasService } from './ocorrencias'
import { consultarRegistroCampo } from '../../modules/inspecoes/registros/application/consultar-campo'
import { definicaoInspecaoCampo, inspecaoCampo } from './campo'
export const consultarCampoNaGestao = () =>
  inspecaoCampo.listar().flatMap((estado) => consultarRegistroCampo(estado, definicaoInspecaoCampo))
export const consultarGestao = criarConsultaGestaoInspecoes(() => new Date())
export const remocaoDaConsulta = criarRemocaoDaConsulta(
  criarRegistrosRemovidosDaSessao(() =>
    modoDemonstracao()
      ? `demo:${repositorioSessaoSeed.lerEmail() ?? ''}`
      : `api:${sessaoOperacional.atual()?.id ?? ''}:${sessaoOperacional.atual()?.frenteId ?? ''}`,
  ),
)
// Identidade demonstrativa preservada; a integração autenticada é uma feature separada.
export const tratamentoOcorrencias = criarTratamentoOcorrencias(
  ocorrenciasService,
  () => new Date(),
  () => 'Rafael Martins',
)

import { criarConsultaOcorrencias } from '../../modules/inspecoes/registros/application/consultar-ocorrencias'
import { consultarOcorrenciasHttp } from '../../modules/inspecoes/registros/infrastructure/ocorrencias-http'
import { sessaoOperacional, modoDemonstracao } from './sessao'
import { repositorioSessaoSeed } from '../../modules/acessos/sessao/infrastructure/repositorioSessaoSeed'
export const consultarOcorrenciasCentrais = criarConsultaOcorrencias(consultarOcorrenciasHttp, () =>
  sessaoOperacional.atual(),
)
