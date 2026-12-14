import type { RepositorioConclusaoChecklist } from '../domain/contratos'
import type { RevisaoInspecao } from '../domain/revisoes'
export function criarConsultaDocumentoRevisao(
  repositorio: Pick<RepositorioConclusaoChecklist, 'emitirDocumento' | 'baixarDocumento'>,
) {
  return async (revisao: RevisaoInspecao, signal?: AbortSignal) => {
    if (revisao.status !== 'SELADA')
      throw new Error('O documento exige revisão selada e confirmada.')
    const documento = await repositorio.emitirDocumento(revisao.id, signal)
    const bytes = await repositorio.baixarDocumento(documento.id, signal)
    return { documento, bytes }
  }
}
