import type { RepositorioTratamentoCentral } from '../domain/contratos'
export function criarTratamentoCentral(
  repositorio: RepositorioTratamentoCentral,
  contexto: () => { frenteId?: string } | null,
) {
  function frente() {
    const id = contexto()?.frenteId
    if (!id) throw new Error('Selecione uma frente operacional.')
    return id
  }
  return {
    async listar(signal?: AbortSignal) {
      return repositorio.listar(frente(), signal)
    },
    async responsaveis(signal?: AbortSignal) {
      return repositorio.responsaveis(frente(), signal)
    },
    obter: repositorio.obter,
    atribuir: repositorio.atribuir,
    submeter: repositorio.submeter,
    decidir: repositorio.decidir,
  }
}
