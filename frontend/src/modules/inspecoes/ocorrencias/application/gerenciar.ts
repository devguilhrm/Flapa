import type { RegistrarOcorrencias, RepositorioOcorrencias } from '../domain/contratos'
import type { NaoConformidade } from '../domain/dados'
export function criarOcorrencias(
  repositorio: RepositorioOcorrencias,
  registrar: RegistrarOcorrencias,
) {
  return {
    listar() {
      const itens = repositorio.ler()
      registrar(itens)
      return itens
    },
    salvar(itens: NaoConformidade[]) {
      const anteriores = repositorio.ler()
      registrar(anteriores)
      repositorio.salvar(itens)
      try {
        registrar(itens)
      } catch (erro) {
        try {
          repositorio.salvar(anteriores)
        } catch {
          throw new Error(
            'A ocorrência foi gravada, mas o histórico falhou e não foi possível restaurar o registro anterior. Recarregue antes de tentar novamente.',
          )
        }
        throw erro
      }
    },
  }
}
