import type { OcorrenciaInspecao } from '../domain/ocorrencia'
import type { ConsultaTratamento } from '../../ocorrencias/domain/contratos'
export function criarConsultaOcorrencias(
  consultar: (
    frenteId: string,
    consulta: ConsultaTratamento,
    signal?: AbortSignal,
  ) => Promise<OcorrenciaInspecao[]>,
  contexto: () => { frenteId?: string } | null,
) {
  return async (consulta: ConsultaTratamento, signal?: AbortSignal) => {
    const frente = contexto()?.frenteId
    if (!frente) throw new Error('Selecione uma frente operacional.')
    return consultar(frente, consulta, signal)
  }
}
