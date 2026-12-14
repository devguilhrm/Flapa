import { requisitarApi, requisitarArquivoApi } from '../../../../lib/api'
import type { RepositorioConclusaoChecklist } from '../domain/contratos'
import {
  converterAnomalia,
  converterClassificacao,
  hashDaRevisao,
  type ClassificacaoConclusaoDto,
  type DocumentoConclusaoDto,
  type EstadoOrdemConclusaoDto,
  type ProgramacaoConclusaoDto,
  type RevisaoConclusaoDto,
} from './api/conclusao'

async function enviar<T>(caminho: string, corpo: unknown, signal?: AbortSignal): Promise<T> {
  return requisitarApi<T>(caminho, { method: 'POST', body: JSON.stringify(corpo), signal })
}

export const conclusaoChecklistHttp: RepositorioConclusaoChecklist = {
  async consultarOrdem(id) {
    const ordem = await requisitarApi<EstadoOrdemConclusaoDto>(`service-orders/${id}`)
    return { status: ordem.status, versao: ordem.version }
  },
  async consultarHash(id) {
    return hashDaRevisao(await requisitarApi<RevisaoConclusaoDto>(`service-orders/revisions/${id}`))
  },
  async selar(id, versao, anomalias) {
    return hashDaRevisao(
      await enviar<RevisaoConclusaoDto>(`service-orders/revisions/${id}/seal`, {
        expectedVersion: versao,
        findings: anomalias.map(converterAnomalia),
      }),
    )
  },
  async confirmar(id, hash, intention) {
    await enviar(`service-orders/revisions/${id}/confirmations`, { hash, intention })
  },
  async concluir(id, expectedVersion) {
    await enviar(`service-orders/${id}/complete`, { expectedVersion })
  },
  emitirDocumento: (id, signal) =>
    enviar<DocumentoConclusaoDto>(`reports/revisions/${id}`, {}, signal),
  async atender(id, orderId) {
    const programacao = await requisitarApi<ProgramacaoConclusaoDto>(`schedule/${id}`)
    if (programacao.status === 'FULFILLED' && programacao.orderId === orderId) return
    await enviar(`schedule/${id}/fulfill`, { expectedVersion: programacao.version, orderId })
  },
  async classificacoes(signal) {
    const [componentes, defeitos] = await Promise.all([
      requisitarApi<ClassificacaoConclusaoDto[]>('catalog/components', { signal }),
      requisitarApi<ClassificacaoConclusaoDto[]>('catalog/defect-types', { signal }),
    ])
    return {
      componentes: componentes.map(converterClassificacao),
      defeitos: defeitos.map(converterClassificacao),
    }
  },
  async baixarDocumento(id, signal) {
    const arquivo = await requisitarArquivoApi(`reports/${encodeURIComponent(id)}/file`, { signal })
    const bytes = new Uint8Array(await arquivo.arrayBuffer())
    if (
      arquivo.type.split(';')[0] !== 'application/pdf' ||
      new TextDecoder().decode(bytes.slice(0, 5)) !== '%PDF-'
    )
      throw new Error('O servidor não retornou um PDF válido. Tente baixar novamente.')
    return bytes
  },
}
