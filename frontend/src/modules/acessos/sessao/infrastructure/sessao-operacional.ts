import { configurarAtorApi, requisitarApi } from '../../../../lib/api'
import type { RepositorioSessaoOperacional, UsuarioOperacional } from '../domain/operacional'

const chave = 'flapa:ator-operacional:v1'
export const repositorioSessaoOperacional: RepositorioSessaoOperacional = {
  async listar() {
    const resposta = await requisitarApi<{ users: UsuarioOperacional[] }>('mvp/directory')
    return resposta.users
  },
  ler() {
    const valor = sessionStorage.getItem(chave)
    if (!valor) return null
    const dados: unknown = JSON.parse(valor)
    if (
      typeof dados !== 'object' ||
      dados === null ||
      !('usuarioId' in dados) ||
      !('frenteId' in dados) ||
      typeof dados.usuarioId !== 'string' ||
      typeof dados.frenteId !== 'string'
    ) {
      throw new Error('A seleção operacional salva é inválida.')
    }
    return { usuarioId: dados.usuarioId, frenteId: dados.frenteId }
  },
  salvar: (usuarioId, frenteId) =>
    sessionStorage.setItem(chave, JSON.stringify({ usuarioId, frenteId })),
  limpar: () => sessionStorage.removeItem(chave),
  aplicarAtor: configurarAtorApi,
}
