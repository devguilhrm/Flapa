import { criarEstadoInspecaoCampo } from '../../modules/inspecoes/campo/application/estado'
import {
  equipamentosCampo,
  estadoInicialCampo,
  gruposCampo,
} from '../../modules/inspecoes/campo/infrastructure/exemplos'
import { repositorioInspecaoCampoLocal } from '../../modules/inspecoes/campo/infrastructure/repositorio-local'
import { consultarSessao } from '../../modules/acessos/sessao/application/gerenciarSessao'
import { repositorioSessaoSeed } from '../../modules/acessos/sessao/infrastructure/repositorioSessaoSeed'
import { consultarHistoricoCampo, podeConsultarCampo } from '../../modules/inspecoes/campo/application/consultar-historico'
import { criarEdicaoAnexosCampo } from '../../modules/inspecoes/campo/application/editar-anexos'
import { arquivosCampoIndexedDb } from '../../modules/inspecoes/campo/infrastructure/arquivos-indexeddb'
import { prepararArquivoCampo, criarPreviaCampo } from '../../modules/inspecoes/campo/infrastructure/arquivos-navegador'
import type { AnexoCampo } from '../../modules/inspecoes/campo/domain/anexos'
const identidadeCampo = () => consultarSessao(repositorioSessaoSeed)
export const inspecaoCampo = criarEstadoInspecaoCampo(
  repositorioInspecaoCampoLocal,
  estadoInicialCampo,
  gruposCampo,
  () => crypto.randomUUID(),
  () => {
    const pessoa = identidadeCampo()
    return pessoa ? { id: pessoa.id, nome: pessoa.nome } : undefined
  },
)

export const consultarHistoricoPessoalCampo = () =>
  consultarHistoricoCampo(inspecaoCampo.listar(), identidadeCampo()?.id)
export const consultarRegistroCampoPorId = (id: string) => {
  const pessoa = identidadeCampo()
  return inspecaoCampo.listar().find((item) => item.id === id && podeConsultarCampo(item, pessoa?.id, pessoa?.perfil === 'administrador'))
}
export const edicaoAnexosCampo = criarEdicaoAnexosCampo(arquivosCampoIndexedDb, repositorioInspecaoCampoLocal, () => crypto.randomUUID())
export { prepararArquivoCampo }
export const visualizarAnexoCampo = async (anexo: AnexoCampo) => criarPreviaCampo(await edicaoAnexosCampo.consultar(anexo))

export { equipamentosCampo, gruposCampo }
export const definicaoInspecaoCampo = { grupos: gruposCampo, equipamentos: equipamentosCampo }
export const consultarPendenciasCampo = inspecaoCampo.pendencias
