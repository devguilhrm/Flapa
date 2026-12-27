import { requisitarApi, requisitarPaginaApi, requisitarArquivoApi } from '../../../../lib/api'
import type { RepositorioTratamentoCentral } from '../domain/contratos'
import type { CandidataReinspecao, NaoConformidade } from '../domain/dados'
import { converterNaoConformidade, type NcDto } from './api/nao-conformidade'

async function comando(id: string, acao: string, corpo: unknown) {
  return converterNaoConformidade(
    await requisitarApi<NcDto>(`nonconformities/${id}/${acao}`, {
      method: 'POST',
      body: JSON.stringify(corpo),
    }),
  )
}
export const tratamentoHttp: RepositorioTratamentoCentral<File> = {
  async candidatas(id, signal) {
    const itens: CandidataReinspecao[] = []
    for (let offset = 0; ; offset += 100) {
      const pagina = await requisitarApi<CandidataReinspecao[]>(
        `nonconformities/${id}/reinspection-candidates?limit=100&offset=${offset}`,
        { signal },
      )
      itens.push(...pagina)
      if (pagina.length < 100) return itens
    }
  },
  vincular: (id, versao, revisaoId) =>
    comando(id, 'reinspections', { expectedVersion: versao, revisionId: revisaoId }),
  async listar(frenteId, signal, consulta = {}) {
    const itens: NaoConformidade[] = []
    for (let offset = 0; ; offset += 100) {
      const pagina = await requisitarPaginaApi<NcDto>(
        `nonconformities?${new URLSearchParams({ ...consulta, workFrontId: frenteId, limit: '100', offset: String(offset) })}`,
        { signal },
      )
      itens.push(...pagina.itens.map(converterNaoConformidade))
      if (!pagina.temProxima) return itens
      if (!pagina.itens.length)
        throw new Error('A paginação de NCs não avançou. Atualize a consulta.')
    }
  },
  async obter(id, signal) {
    return converterNaoConformidade(await requisitarApi<NcDto>(`nonconformities/${id}`, { signal }))
  },
  async responsaveis(frenteId, signal) {
    return (
      await requisitarApi<{ id: string; name: string }[]>(
        `catalog/users?workFrontId=${encodeURIComponent(frenteId)}`,
        { signal },
      )
    ).map((pessoa) => ({ id: pessoa.id, nome: pessoa.name }))
  },
  atribuir: (id, versao, responsavelId, prazo) =>
    comando(id, 'assign', {
      expectedVersion: versao,
      responsibleId: responsavelId,
      deadline: prazo,
    }),
  async submeter(id, versao, descricao, inicio, justificativa, arquivo) {
    if (!arquivo)
      return comando(id, 'submit', {
        expectedVersion: versao,
        description: descricao,
        startedAt: inicio,
        absenceReason: justificativa,
      })
    const corpo = new FormData()
    corpo.set('expectedVersion', String(versao))
    corpo.set('description', descricao)
    corpo.set('startedAt', inicio)
    corpo.set('evidenceId', crypto.randomUUID())
    if (justificativa) corpo.set('absenceReason', justificativa)
    corpo.set('file', arquivo)
    return converterNaoConformidade(
      await requisitarApi<NcDto>(`nonconformities/${id}/submit`, { method: 'POST', body: corpo }),
    )
  },
  async evidencia(id, evidenciaId, signal) {
    const blob = await requisitarArquivoApi(`nonconformities/${id}/evidence/${evidenciaId}`, {
      signal,
    })
    return { conteudo: await blob.arrayBuffer(), tipo: blob.type }
  },
  decidir: (id, versao, cicloId, aprovada, observacao) =>
    comando(id, 'review', {
      expectedVersion: versao,
      cycleId: cicloId,
      approved: aprovada,
      observation: observacao,
    }),
}
