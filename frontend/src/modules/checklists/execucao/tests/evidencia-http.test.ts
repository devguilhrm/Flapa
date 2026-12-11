import { afterEach, describe, expect, it, vi } from 'vitest'
import { criarExecucaoHttp } from '../infrastructure/execucao-http'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('Execução pelo contrato Spring', () => {
  it('envia lote atômico com versão e condições canônicas', async () => {
    const transporte = vi.fn().mockResolvedValue(new Response(JSON.stringify({ version: 8 })))
    vi.stubGlobal('fetch', transporte)
    const respostas = {
      a: { condicao: 'CONFORME' as const, observacao: '' },
      b: { condicao: 'NAO_CONFORME' as const, observacao: 'Vazamento' },
      c: { condicao: 'NAO_APLICAVEL' as const, observacao: 'Sem acessório' },
      d: { observacao: '' },
    }
    expect(await criarExecucaoHttp().salvar('revisao', 7, respostas)).toEqual({ versaoLock: 8 })
    expect(transporte.mock.calls[0][0]).toBe('/api/v1/service-orders/revisions/revisao/answers')
    expect(transporte.mock.calls[0][1].method).toBe('POST')
    expect(JSON.parse(transporte.mock.calls[0][1].body)).toEqual({
      expectedVersion: 7,
      responses: [
        { itemId: 'a', condition: 'CONFORMING', observation: '' },
        { itemId: 'b', condition: 'NONCONFORMING', observation: 'Vazamento' },
        { itemId: 'c', condition: 'NOT_APPLICABLE', observation: 'Sem acessório' },
      ],
    })
    expect(respostas.a).not.toHaveProperty('id')
  })
  it('não envia lote vazio', async () => {
    const transporte = vi.fn()
    vi.stubGlobal('fetch', transporte)
    expect(await criarExecucaoHttp().salvar('revisao', 7, {})).toEqual({ versaoLock: 7 })
    expect(transporte).not.toHaveBeenCalled()
  })
  it('encadeia versão das respostas no multipart dirigido ao item', async () => {
    const id = '00000000-0000-4000-8000-000000000001'
    vi.spyOn(crypto, 'randomUUID').mockReturnValue(id)
    const transporte = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ version: 2 })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ version: 3 })))
    vi.stubGlobal('fetch', transporte)
    const arquivo = new File(['foto'], 'estado.png', { type: 'image/png' })
    const resultado = await criarExecucaoHttp().enviarEvidencia('revisao', 'item', arquivo, 1, {
      item: { condicao: 'CONFORME', observacao: '' },
    })
    expect(transporte.mock.calls[1][0]).toBe(
      '/api/v1/service-orders/revisions/revisao/items/item/evidence',
    )
    const dados = transporte.mock.calls[1][1].body as FormData
    expect(dados.get('id')).toBe(id)
    expect(dados.get('expectedVersion')).toBe('2')
    expect(dados.get('file')).toBe(arquivo)
    expect(resultado).toMatchObject({ id, nome: 'estado.png', versaoLock: 3 })
  })
  it('preserva conflito sem repetir escrita', async () => {
    const transporte = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ code: 'VERSION_CONFLICT', detail: 'Revisão alterada.' }), {
        status: 409,
      }),
    )
    vi.stubGlobal('fetch', transporte)
    await expect(
      criarExecucaoHttp().salvar('revisao', 1, { item: { condicao: 'CONFORME', observacao: '' } }),
    ).rejects.toMatchObject({ status: 409 })
    expect(transporte).toHaveBeenCalledTimes(1)
  })
})
