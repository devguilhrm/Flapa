export type CadastroAdministrativo = {
  tipo: 'frente' | 'usuario' | 'vinculo'
  id: string
  nome: string
  codigo: string
  perfil: 'tecnico' | 'administrador'
  frenteId: string
  usuarioId: string
}
export type RepositorioAdministracao = {
  enviar: (pedido: CadastroAdministrativo) => Promise<void>
  frentes: (signal?: AbortSignal) => Promise<{ id: string; nome: string }[]>
}
