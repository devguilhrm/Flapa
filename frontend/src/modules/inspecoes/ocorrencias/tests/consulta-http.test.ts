import { afterEach, expect, it, vi } from 'vitest'
import { tratamentoHttp } from '../infrastructure/tratamento-http'

afterEach(() => vi.unstubAllGlobals())
it('consulta todas as páginas de NC mantendo o recorte central', async () => {
  const transporte = vi.fn(async (url: string) => {
    const parametros = new URL(url, 'http://localhost').searchParams
    const offset = Number(parametros.get('offset'))
    const itens = Array.from({ length: offset === 0 ? 100 : 5 }, (_, i) => ({
      id: `nc-${offset + i}`,
      descricao: 'Freio',
      criticidade: 'HIGH',
      situacao: 'OPEN',
      versao: 1,
      responsavel_id: null,
      prazo_conclusao_em: null,
      cycleId: null,
      orderId: 'os',
      equipmentId: 'equipamento',
      fleetNumber: 'FL-01',
      equipmentName: 'Trator',
      itemDescription: 'Freio',
      componentName: 'Vedação',
      defectTypeName: 'Vazamento',
      responsibleName: null,
      actionDescription: null,
      executorId: null,
    }))
    return new Response(JSON.stringify(itens), {
      headers: {
        'X-Total-Count': '105',
        'X-Limit': '100',
        'X-Offset': String(offset),
        'X-Has-Next': String(offset === 0),
      },
    })
  })
  vi.stubGlobal('fetch', transporte)
  const itens = await tratamentoHttp.listar('frente', undefined, { q: 'freio', severity: 'HIGH' })
  expect(itens).toHaveLength(105)
  expect(new Set(itens.map((item) => item.id)).size).toBe(105)
  expect(
    transporte.mock.calls.map(([url]) => {
      const q = new URL(url, 'http://localhost').searchParams
      return [q.get('offset'), q.get('q'), q.get('severity'), q.get('workFrontId')]
    }),
  ).toEqual([
    ['0', 'freio', 'HIGH', 'frente'],
    ['100', 'freio', 'HIGH', 'frente'],
  ])
})
it('recusa uma página que anuncia continuidade sem retornar itens', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response('[]', {
          headers: {
            'X-Total-Count': '105',
            'X-Limit': '100',
            'X-Offset': '0',
            'X-Has-Next': 'true',
          },
        }),
    ),
  )
  await expect(tratamentoHttp.listar('frente')).rejects.toThrow('A paginação de NCs não avançou')
})
