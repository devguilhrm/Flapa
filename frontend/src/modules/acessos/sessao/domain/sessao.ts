export type Perfil = 'administrador' | 'tecnico'

export type Identidade = {
  offline?: boolean
  id: string
  email: string
  nome: string
  perfil: Perfil
  frenteId?: string
  frenteNome?: string
}
