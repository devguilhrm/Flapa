import { requisitarApi, requisitarPaginaApi } from '../../../../lib/api'
import type {
  RepositorioCatalogo,
  ResumoCatalogo,
  VersaoCatalogo,
  RascunhoDefinicao,
} from '../domain/catalogo'

function converterRascunho(salvo: RascunhoDefinicao): RascunhoDefinicao {
  return {
    ...salvo,
    definition: { ...salvo.definition, categoryId: salvo.definition.categoryId ?? '' },
  }
}

export const catalogoChecklistHttp: RepositorioCatalogo = {
  consultarRascunho: (id, signal) =>
    requisitarApi<RascunhoDefinicao>(`catalog/checklist-drafts/${encodeURIComponent(id)}`, {
      signal,
    }).then(converterRascunho),
  async rascunhos(signal) {
    const resultado: RascunhoDefinicao[] = []
    for (let offset = 0; ; offset += 100) {
      const pagina = await requisitarApi<RascunhoDefinicao[]>(
        `catalog/checklist-drafts?limit=100&offset=${offset}`,
        { signal },
      )
      resultado.push(...pagina.map(converterRascunho))
      if (pagina.length < 100) return resultado
    }
  },
  salvarRascunho: (id, versao, definition) =>
    requisitarApi<RascunhoDefinicao>(`catalog/checklist-drafts/${encodeURIComponent(id)}`, {
      method: 'POST',
      body: JSON.stringify({
        expectedVersion: versao,
        definition: { ...definition, categoryId: definition.categoryId || null },
      }),
    }).then(converterRascunho),
  listar(busca, categoria, offset, signal) {
    const parametros = new URLSearchParams({ limit: '20', offset: String(offset) })
    if (busca.trim()) parametros.set('q', busca.trim())
    if (categoria) parametros.set('categoryId', categoria)
    return requisitarPaginaApi<ResumoCatalogo>(`catalog/checklists?${parametros}`, { signal })
  },
  async categorias(signal) {
    const resultado: { id: string; nome: string }[] = []
    for (let offset = 0; ; offset += 100) {
      const itens = await requisitarApi<{ id: string; name: string }[]>(
        `catalog/equipment/references/categories?limit=100&offset=${offset}`,
        { signal },
      )
      resultado.push(...itens.map((item) => ({ id: item.id, nome: item.name })))
      if (itens.length < 100) return resultado
    }
  },
  consultar: (id, signal) =>
    requisitarApi<VersaoCatalogo>(`catalog/checklists/${encodeURIComponent(id)}`, { signal }),
  publicar: (comando) =>
    requisitarApi<void>('catalog/checklists', { method: 'POST', body: JSON.stringify(comando) }),
}
