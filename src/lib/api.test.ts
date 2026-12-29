import { afterEach, describe, expect, it, vi } from 'vitest'
import { requisitarApi } from './api'

afterEach(() => vi.unstubAllGlobals())
describe('Contrato de erro do cliente HTTP', () => {
  it('preserva código e erros de campo enviados pelo backend FLAPA', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            code: 'VALIDATION_ERROR',
            detail: 'Corrija os campos.',
            fieldErrors: [{ field: 'frota', message: 'Informe a frota.' }],
          }),
          { status: 400 },
        ),
      ),
    )
    await expect(requisitarApi('equipamentos/')).rejects.toMatchObject({
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Corrija os campos.',
      fields: { frota: ['Informe a frota.'] },
    })
  })
  it('mantém compatibilidade com fields e ignora formatos inválidos', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(
            JSON.stringify({ detail: 'Inválido', fields: { frota: ['Duplicada'], invalido: 42 } }),
            { status: 422 },
          ),
        ),
    )
    await expect(requisitarApi('equipamentos/')).rejects.toMatchObject({
      status: 422,
      fields: { frota: ['Duplicada'] },
    })
  })
  it('mantém um erro compreensível para falha de proxy sem JSON', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('<html>indisponível</html>', { status: 502 })),
    )
    await expect(requisitarApi('equipamentos/')).rejects.toMatchObject({
      status: 502,
      message: 'A API respondeu com erro (502).',
    })
  })
  it('aceita uma resposta sem corpo', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })))
    await expect(requisitarApi('equipamentos/1/', { method: 'DELETE' })).resolves.toBeUndefined()
  })
})
