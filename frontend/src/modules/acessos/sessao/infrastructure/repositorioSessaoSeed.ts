import usuarios from './seeds/usuarios.json'
import type { ContaDemonstracao, RepositorioSessao } from '../domain/contratos'

// Chave estável da sessão da aba; rascunhos usam outras chaves e não são removidos.
const CHAVE_SESSAO = 'flapa:usuario-demonstracao'

const contas: ContaDemonstracao[] = usuarios.map((item) => {
  if (item.perfil !== 'administrador' && item.perfil !== 'tecnico') {
    throw new Error(`Perfil inválido no seed: ${item.email}`)
  }
  return { ...item, perfil: item.perfil }
})

export const repositorioSessaoSeed: RepositorioSessao = {
  encontrarConta: (email) => contas.find((conta) => conta.email === email),
  lerEmail: () => sessionStorage.getItem(CHAVE_SESSAO),
  guardarEmail: (email) => sessionStorage.setItem(CHAVE_SESSAO, email),
  removerEmail: () => sessionStorage.removeItem(CHAVE_SESSAO),
}
