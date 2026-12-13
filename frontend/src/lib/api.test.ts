import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  checkHealth,
  configurarAtorApi,
  requisitarApi,
  requisitarArquivoApi,
  requisitarPaginaApi,
} from './api'

afterEach(() => {
  vi.unstubAllGlobals()
  configurarAtorApi(null)
})
describe('Contrato de erro do cliente HTTP', () => {
  it('aceita comando de catálogo bem-sucedido com 200 sem corpo', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 200 })))
    await expect(
      requisitarApi('catalog/categories', { method: 'POST', body: '{}' }),
    ).resolves.toBeUndefined()
  })
  it('recupera bytes de documento sem tentar decodificar JSON', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response('%PDF-1.7', { headers: { 'Content-Type': 'application/pdf' } }),
        ),
    )
    configurarAtorApi('inspetor', 'frente')
    const arquivo = await requisitarArquivoApi('reports/documento/file')
    expect(await arquivo.text()).toBe('%PDF-1.7')
    expect(arquivo.type).toBe('application/pdf')
    expect(new Headers(vi.mocked(fetch).mock.calls[0][1]?.headers).get('X-Actor-Id')).toBe(
      'inspetor',
    )
  })
  it('lê metadados de paginação do contrato Spring sem confundir tamanho da página com total', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('[{"id":"ordem"}]', {
          headers: {
            'X-Total-Count': '91',
            'X-Limit': '1',
            'X-Offset': '5',
            'X-Has-Next': 'true',
          },
        }),
      ),
    )
    await expect(requisitarPaginaApi('service-orders')).resolves.toEqual({
      itens: [{ id: 'ordem' }],
      total: 91,
      limite: 1,
      deslocamento: 5,
      temProxima: true,
    })
  })
  it('não fabrica total quando o servidor não informa paginação', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('[]')))
    await expect(requisitarPaginaApi('service-orders')).rejects.toThrow('Paginação inválida')
  })
  it('mantém multipart com limite definido pelo navegador', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}')))
    const corpo = new FormData()
    corpo.append('file', new Blob(['imagem']), 'imagem.png')
    await requisitarApi('service-orders/revisions/revisao/items/item/evidence', {
      method: 'POST',
      body: corpo,
    })
    expect(new Headers(vi.mocked(fetch).mock.calls[0][1]?.headers).has('Content-Type')).toBe(false)
    expect(vi.mocked(fetch).mock.calls[0][1]?.body).toBe(corpo)
  })
  it('trocar apenas a frente também invalida a resposta anterior', async () => {
    let responder!: (resposta: Response) => void
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(
        () =>
          new Promise((resolve) => {
            responder = resolve
          }),
      ),
    )
    configurarAtorApi('mesmo-ator', 'norte')
    const consulta = requisitarApi('catalog/equipment')
    configurarAtorApi('mesmo-ator', 'sul')
    responder(new Response('[]'))
    await expect(consulta).rejects.toMatchObject({ name: 'AbortError' })
  })
  it('descarta resposta de um ator anterior mesmo se o transporte não interromper a entrega', async () => {
    let responder!: (resposta: Response) => void
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(
        () =>
          new Promise((resolve) => {
            responder = resolve
          }),
      ),
    )
    configurarAtorApi('anterior')
    const requisicao = requisitarApi('catalog/work-fronts')
    configurarAtorApi('atual')
    responder(new Response('[]'))
    await expect(requisicao).rejects.toMatchObject({ name: 'AbortError' })
  })
  it('envia o ator declarado e deixa de enviá-lo após sair', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(() => Promise.resolve(new Response('{}'))),
    )
    configurarAtorApi('ator-1')
    await requisitarApi('catalog/work-fronts')
    expect(new Headers(vi.mocked(fetch).mock.calls[0][1]?.headers).get('X-Actor-Id')).toBe('ator-1')
    configurarAtorApi(null)
    await requisitarApi('catalog/work-fronts')
    expect(new Headers(vi.mocked(fetch).mock.calls[1][1]?.headers).has('X-Actor-Id')).toBe(false)
  })
  it('aceita o contrato real de disponibilidade do Spring', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ situacao: 'disponivel' }))),
    )
    await expect(checkHealth()).resolves.toBeUndefined()
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/health'), expect.anything())
  })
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

describe('Falhas de transporte acionáveis', () => {
  it('preserva cancelamento durante a leitura do corpo paginado', async () => {
    const resposta = new Response('[]')
    vi.spyOn(resposta, 'json').mockRejectedValue(new DOMException('Cancelado', 'AbortError'))
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(resposta))
    await expect(requisitarPaginaApi('service-orders')).rejects.toMatchObject({
      name: 'AbortError',
    })
  })
  it('recusa HTML de proxy em download sem apresentá-lo como arquivo', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response('<html>Proxy</html>', { headers: { 'Content-Type': 'text/html' } }),
        ),
    )
    await expect(requisitarArquivoApi('reports/documento/file')).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    })
  })
  it('tipa JSON inválido em lista como resposta inválida', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>Proxy</html>')))
    await expect(requisitarPaginaApi('service-orders')).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    })
  })
  it('tipa ausência de metadados da lista sem fabricar paginação', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('[]')))
    await expect(requisitarPaginaApi('service-orders')).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    })
  })
  it('traduz falha de rede em mensagem operacional', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(requisitarApi('catalog/equipment')).rejects.toMatchObject({
      code: 'NETWORK_UNAVAILABLE',
      message: 'Não foi possível acessar o servidor. Verifique a conexão e tente novamente.',
    })
  })
  it('não trata HTML de proxy com HTTP 200 como dados válidos', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>Login do proxy</html>')))
    await expect(requisitarApi('catalog/equipment')).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    })
  })
})

it('encerra requisição sem resposta com timeout acionável', async () => {
  vi.useFakeTimers()
  try {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener('abort', () =>
              reject(new DOMException('Aborted', 'AbortError')),
            )
          }),
      ),
    )
    const requisicao = requisitarApi('catalog/equipment')
    const verificacao = expect(requisicao).rejects.toMatchObject({ code: 'REQUEST_TIMEOUT' })
    await vi.advanceTimersByTimeAsync(30000)
    await verificacao
  } finally {
    vi.useRealTimers()
  }
})
