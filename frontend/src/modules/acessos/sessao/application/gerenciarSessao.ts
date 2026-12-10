import type { ContaDemonstracao, RepositorioSessao } from '../domain/contratos'
import type { Identidade } from '../domain/sessao'

function identidade({ id, nome, email, perfil }: ContaDemonstracao): Identidade {
  return { id, nome, email, perfil }
}

export function consultarSessao(repositorio: RepositorioSessao): Identidade | null {
  const email = repositorio.lerEmail()
  const conta = email ? repositorio.encontrarConta(email) : undefined
  return conta ? identidade(conta) : null
}

export function entrarSessao(
  repositorio: RepositorioSessao,
  email: string,
  senha: string,
): Identidade {
  const conta = repositorio.encontrarConta(email.trim().toLowerCase())
  if (!conta || conta.senha !== senha) {
    throw Object.assign(new Error('E-mail ou senha inválidos.'), { status: 401 })
  }
  repositorio.guardarEmail(conta.email)
  return identidade(conta)
}

export function encerrarSessao(repositorio: RepositorioSessao): void {
  repositorio.removerEmail()
}
