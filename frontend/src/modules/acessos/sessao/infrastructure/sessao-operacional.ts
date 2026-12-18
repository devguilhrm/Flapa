import { configurarAtorApi, requisitarApi } from '../../../../lib/api'
import type { RepositorioSessaoOperacional, UsuarioOperacional } from '../domain/operacional'
import type { Identidade } from '../domain/sessao'

const chave = 'flapa:ator-operacional:v1'
const chaveOffline = 'flapa:contexto-offline-preparado:v1'
function restaurarOffline(): Identidade | null {
  const texto = localStorage.getItem(chaveOffline)
  if (!texto) return null
  const valor: unknown = JSON.parse(texto)
  if (
    typeof valor !== 'object' ||
    valor === null ||
    !('id' in valor) ||
    typeof valor.id !== 'string' ||
    !('frenteId' in valor) ||
    typeof valor.frenteId !== 'string' ||
    !('nome' in valor) ||
    typeof valor.nome !== 'string' ||
    !('perfil' in valor) ||
    (valor.perfil !== 'tecnico' && valor.perfil !== 'administrador')
  )
    throw new Error('O contexto offline preparado é inválido. Valide a seleção online.')
  return valor as Identidade
}
export const repositorioSessaoOperacional: RepositorioSessaoOperacional = {
  async listar() {
    const resposta = await requisitarApi<{ users: UsuarioOperacional[] }>('mvp/directory')
    return resposta.users
  },
  ler() {
    const valor = sessionStorage.getItem(chave)
    if (!valor) {
      const preparada = restaurarOffline()
      return preparada ? { usuarioId: preparada.id, frenteId: preparada.frenteId! } : null
    }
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
  limpar: () => {
    sessionStorage.removeItem(chave)
    localStorage.removeItem(chaveOffline)
  },
  prepararOffline: (identidade) => {
    try {
      localStorage.setItem(chaveOffline, JSON.stringify(identidade))
    } catch {
      throw new Error(
        'Não foi possível preservar o contexto offline. Verifique o espaço e as permissões do navegador; a cópia da execução foi conservada.',
      )
    }
  },
  restaurarOffline,
  aplicarAtor: configurarAtorApi,
}
