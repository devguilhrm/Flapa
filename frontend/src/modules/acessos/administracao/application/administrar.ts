import type { CadastroAdministrativo, RepositorioAdministracao } from '../domain/contratos'
export function criarAdministracao(repositorio: RepositorioAdministracao) {
  return {
    frentes: repositorio.frentes,
    async enviar(pedido: CadastroAdministrativo) {
      if (pedido.tipo !== 'vinculo' && !pedido.nome.trim()) throw new Error('Informe o nome.')
      if (pedido.tipo === 'frente' && !pedido.codigo.trim())
        throw new Error('Informe o código da frente.')
      if (pedido.tipo !== 'frente' && !pedido.frenteId) throw new Error('Selecione a frente.')
      if (pedido.tipo === 'vinculo' && !/^[a-f0-9-]{36}$/i.test(pedido.usuarioId))
        throw new Error('Informe o UUID do usuário.')
      await repositorio.enviar(pedido)
    },
  }
}
