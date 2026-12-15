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
      const usuarios = await repositorio.listar()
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
  }
}
