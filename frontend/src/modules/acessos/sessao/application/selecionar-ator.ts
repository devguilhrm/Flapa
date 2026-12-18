import type {
  RepositorioSessaoOperacional,
  SessaoOperacional,
  UsuarioOperacional,
} from '../domain/operacional'
import type { Identidade } from '../domain/sessao'

function selecionar(
  usuarios: UsuarioOperacional[],
  usuarioId: string,
  frenteId: string,
): Identidade {
  const usuario = usuarios.find((item) => item.id === usuarioId)
  const frente = usuario?.workFronts.find((item) => item.id === frenteId)
  if (!usuario || !frente) {
    throw new Error('Selecione um usuário ativo e uma frente vinculada.')
  }
  return {
    id: usuario.id,
    nome: usuario.name,
    email: '',
    perfil: usuario.role,
    frenteId,
    frenteNome: frente.name,
  }
}

export function criarSessaoOperacional(
  repositorio: RepositorioSessaoOperacional,
): SessaoOperacional {
  let geracao = 0
  let atual: Identidade | null = null
  return {
    atual: () => atual,
    listar: () => repositorio.listar(),
    async consultar() {
      atual = null
      const consulta = ++geracao
      repositorio.aplicarAtor(null)
      const salva = repositorio.ler()
      if (!salva) return null
      let usuarios: UsuarioOperacional[]
      try {
        usuarios = await repositorio.listar()
      } catch (erro) {
        if (consulta !== geracao) return null
        const semRede =
          typeof erro === 'object' &&
          erro !== null &&
          'code' in erro &&
          (erro.code === 'NETWORK_UNAVAILABLE' || erro.code === 'REQUEST_TIMEOUT')
        const preparada = semRede ? repositorio.restaurarOffline?.() : null
        if (!preparada || preparada.id !== salva.usuarioId || preparada.frenteId !== salva.frenteId)
          throw erro
        atual = { ...preparada, offline: true }
        repositorio.aplicarAtor(atual.id, atual.frenteId)
        return atual
      }
      if (consulta !== geracao) return null
      if (
        !usuarios.some(
          (usuario) =>
            usuario.id === salva.usuarioId &&
            usuario.workFronts.some((frente) => frente.id === salva.frenteId),
        )
      ) {
        repositorio.limpar()
        return null
      }
      const identidade = selecionar(usuarios, salva.usuarioId, salva.frenteId)
      atual = identidade
      repositorio.aplicarAtor(identidade.id, identidade.frenteId)
      return identidade
    },
    async entrar(usuarioId, frenteId) {
      atual = null
      const entrada = ++geracao
      repositorio.aplicarAtor(null)
      const identidade = selecionar(await repositorio.listar(), usuarioId, frenteId)
      if (entrada !== geracao)
        throw new Error('A seleção de usuário foi substituída. Tente novamente.')
      repositorio.salvar(usuarioId, frenteId)
      atual = identidade
      repositorio.aplicarAtor(identidade.id, identidade.frenteId)
      return identidade
    },
    sair() {
      atual = null
      geracao++
      repositorio.aplicarAtor(null)
      repositorio.limpar()
    },
    prepararOffline() {
      if (!atual || atual.offline || !repositorio.prepararOffline)
        throw new Error('Valide o contexto online antes de preparar a continuidade offline.')
      repositorio.prepararOffline(atual)
    },
  }
}
