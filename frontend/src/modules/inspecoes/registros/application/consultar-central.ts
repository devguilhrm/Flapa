import type { RepositorioConsultaInspecoes } from '../domain/contratos'

export function criarConsultaInspecoesCentral(
  repositorio: RepositorioConsultaInspecoes,
  contexto: () => { frenteId?: string } | null,
) {
  return async (signal?: AbortSignal) => {
    const frente = contexto()?.frenteId
    if (!frente) throw new Error('Selecione uma frente operacional antes de consultar inspeções.')
    return repositorio.listar(frente, signal)
  }
}
