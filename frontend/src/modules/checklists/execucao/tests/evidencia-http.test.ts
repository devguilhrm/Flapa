import { afterEach, describe, expect, it, vi } from 'vitest'
import { criarExecucaoHttp } from '../infrastructure/execucao-http'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('Identidade da resposta antes de anexar evidência', () => {
  it('usa o mesmo ID no lote salvo e no upload quando o rascunho não tinha ID', async () => {
    const id = '00000000-0000-4000-8000-000000000001'
    vi.spyOn(crypto, 'randomUUID').mockReturnValue(id)
    const fetchApi = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ versao_lock: 2 })))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 'foto-1', nome: 'estado.png', versao_lock: 3 })),
      )
    vi.stubGlobal('fetch', fetchApi)
    const caso = criarExecucaoHttp(vi.fn())
    const respostas = { item: { condicao: 'CONFORME' as const, observacao: '' } }
    const resultado = await caso.enviarEvidencia(
      'revisao',
      'item',
      new File(['foto'], 'estado.png'),
      1,
      respostas,
    )
    expect(JSON.parse(fetchApi.mock.calls[0][1].body).respostas[0].id).toBe(id)
    expect(fetchApi.mock.calls[1][0]).toContain(`/respostas/${id}/evidencias/`)
    expect(resultado).toMatchObject({ id: 'foto-1', respostaId: id, versaoLock: 3 })
    expect(respostas.item).not.toHaveProperty('id')
  })
})
