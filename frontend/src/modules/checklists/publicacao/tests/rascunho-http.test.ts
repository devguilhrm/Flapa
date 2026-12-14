import { afterEach, expect, it, vi } from 'vitest'
import { catalogoChecklistHttp } from '../infrastructure/catalogo-http'
afterEach(() => vi.unstubAllGlobals())
it('envia categoria ainda não escolhida como null e restaura vazio para o formulário', async () => {
  const transporte = vi.fn(async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body))
    expect(body.definition.categoryId).toBeNull()
    return new Response(
      JSON.stringify({
        id: 'rascunho',
        version: 1,
        definition: body.definition,
        updatedAt: '2026-12-14T10:00:00Z',
      }),
    )
  })
  vi.stubGlobal('fetch', transporte)
  const resultado = await catalogoChecklistHttp.salvarRascunho('rascunho', 0, {
    modelId: 'modelo',
    versionId: 'versao',
    name: '',
    categoryId: '',
    groups: [],
  })
  expect(resultado.definition.categoryId).toBe('')
})
