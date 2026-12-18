import type { Identidade, Perfil } from './sessao'

export type FrenteOperacional = { id: string; code: string; name: string }
export type UsuarioOperacional = {
  id: string
  name: string
  role: Perfil
  workFronts: FrenteOperacional[]
}
export type RepositorioSessaoOperacional = {
  listar: () => Promise<UsuarioOperacional[]>
  ler: () => { usuarioId: string; frenteId: string } | null
  salvar: (usuarioId: string, frenteId: string) => void
  limpar: () => void
  aplicarAtor: (id: string | null, frenteId?: string) => void
  prepararOffline?: (identidade: Identidade) => void
  restaurarOffline?: () => Identidade | null
}
export type SessaoOperacional = {
  atual: () => Identidade | null
  listar: () => Promise<UsuarioOperacional[]>
  consultar: () => Promise<Identidade | null>
  entrar: (usuarioId: string, frenteId: string) => Promise<Identidade>
  sair: () => void
  prepararOffline: () => void
}
