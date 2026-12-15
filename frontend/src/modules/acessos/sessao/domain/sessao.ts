export type Perfil = 'administrador' | 'tecnico'

export type Identidade = {
  id: string
  email: string
  nome: string
  perfil: Perfil
  frenteId?: string
  frenteNome?: string
}
