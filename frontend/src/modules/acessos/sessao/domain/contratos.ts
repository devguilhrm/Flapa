import type { Identidade } from './sessao'

export type ContaDemonstracao = Identidade & { senha: string }

export type RepositorioSessao = {
  encontrarConta: (email: string) => ContaDemonstracao | undefined
  lerEmail: () => string | null
  guardarEmail: (email: string) => void
  removerEmail: () => void
}
