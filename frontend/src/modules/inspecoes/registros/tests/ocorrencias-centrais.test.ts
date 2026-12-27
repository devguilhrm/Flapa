import { afterEach, expect, it, vi } from 'vitest'
import { consultarOcorrenciasHttp } from '../infrastructure/ocorrencias-http'

afterEach(() => vi.unstubAllGlobals())
it('percorre a projeção de ocorrências por resposta e conserva vínculo distinto da NC', async () => {
  const transporte = vi.fn(async (url: string) => {
    const q = new URL(url, 'http://localhost').searchParams
    const offset = Number(q.get('offset'))
    return new Response(
      JSON.stringify(
        Array.from({ length: offset === 0 ? 100 : 1 }, (_, i) => ({
          id: `resposta-${offset + i}:nc`,
          responseId: `resposta-${offset + i}`,
          revisionId: 'revisao',
          orderId: 'os',
          equipmentId: 'eq',
          nonconformityId: 'nc',
          fleetNumber: 'FL',
          equipmentName: 'Trator',
          itemDescription: 'Freio',
          description: 'Vazamento',
          severity: 'HIGH',
          status: 'OPEN',
          componentName: 'Freio',
          defectTypeName: 'Vazamento',
          responsibleName: null,
          deadline: null,
          recordedAt: '2026-12-26T12:00:00Z',
        })),
      ),
      {
        headers: {
          'X-Total-Count': '101',
          'X-Has-Next': String(offset === 0),
          'X-Limit': '100',
          'X-Offset': String(offset),
        },
      },
    )
  })
  vi.stubGlobal('fetch', transporte)
  const itens = await consultarOcorrenciasHttp('frente', {
    q: 'freio',
    from: '2026-12-26T03:00:00Z',
  })
  expect(itens).toHaveLength(101)
  expect(itens[0]).toMatchObject({
    id: 'resposta-0:nc',
    naoConformidadeId: 'nc',
    revisaoId: 'revisao',
  })
  expect(transporte.mock.calls.map(([url]) => new URL(url, 'http://localhost').pathname)).toEqual([
    '/api/v1/service-orders/occurrences',
    '/api/v1/service-orders/occurrences',
  ])
  expect(new URL(transporte.mock.calls[1][0], 'http://localhost').searchParams.get('from')).toBe(
    '2026-12-26T03:00:00Z',
  )
})
