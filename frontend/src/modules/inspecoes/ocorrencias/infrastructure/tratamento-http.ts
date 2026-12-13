import { requisitarApi } from '../../../../lib/api'
import type { RepositorioTratamentoCentral } from '../domain/contratos'
import type { NaoConformidade } from '../domain/dados'
import { converterNaoConformidade, type NcDto } from './api/nao-conformidade'

async function comando(id: string, acao: string, corpo: unknown) {
  return converterNaoConformidade(
    await requisitarApi<NcDto>(`nonconformities/${id}/${acao}`, {
      method: 'POST',
      body: JSON.stringify(corpo),
    }),
  )
}
export const tratamentoHttp: RepositorioTratamentoCentral = {
  async listar(frenteId, signal) {
    const itens: NaoConformidade[] = []
    for (let offset = 0; ; offset += 100) {
      const pagina = await requisitarApi<NcDto[]>(
        `nonconformities?${new URLSearchParams({ workFrontId: frenteId, limit: '100', offset: String(offset) })}`,
        { signal },
      )
      itens.push(...pagina.map(converterNaoConformidade))
      if (pagina.length < 100) return itens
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
  submeter: (id, versao, descricao, inicio) =>
    comando(id, 'submit', { expectedVersion: versao, description: descricao, startedAt: inicio }),
  decidir: (id, versao, cicloId, aprovada, observacao) =>
    comando(id, 'review', {
      expectedVersion: versao,
      cycleId: cicloId,
      approved: aprovada,
      observation: observacao,
    }),
}
