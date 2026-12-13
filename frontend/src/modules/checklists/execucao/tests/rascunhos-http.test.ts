import { afterEach, expect, it, vi } from 'vitest'
import { repositorioInspecoesRascunhoHttp } from '../infrastructure/api/repositorio-inspecoes-http'

afterEach(() => vi.unstubAllGlobals())
it('interpreta array e contexto da API canônica sem DTO legado results/revisao_atual', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(
          JSON.stringify([
            { id: 'ordem', status: 'IN_PROGRESS', context: { revisionStatus: 'DRAFT' } },
          ]),
          {
            headers: {
              'X-Total-Count': '1',
              'X-Limit': '100',
              'X-Offset': '0',
              'X-Has-Next': 'false',
            },
          },
        ),
    ),
  )
  await expect(repositorioInspecoesRascunhoHttp.listar('frente')).resolves.toEqual([
    { id: 'ordem', statusRevisao: 'RASCUNHO' },
  ])
})
