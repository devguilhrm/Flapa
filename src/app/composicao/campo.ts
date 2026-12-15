import { criarEstadoInspecaoCampo } from '../../modules/inspecoes/campo/application/estado'
import {
  equipamentosCampo,
  estadoInicialCampo,
  gruposCampo,
} from '../../modules/inspecoes/campo/infrastructure/exemplos'
import { repositorioInspecaoCampoLocal } from '../../modules/inspecoes/campo/infrastructure/repositorio-local'
export const inspecaoCampo = criarEstadoInspecaoCampo(
  repositorioInspecaoCampoLocal,
  estadoInicialCampo,
  gruposCampo,
)

export { equipamentosCampo, gruposCampo }
export const definicaoInspecaoCampo = { grupos: gruposCampo, equipamentos: equipamentosCampo }
export const consultarPendenciasCampo = inspecaoCampo.pendencias
