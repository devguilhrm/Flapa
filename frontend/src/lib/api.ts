import { registrarGravacaoApi } from './gravacoes-api'
import { configurarContextoLocal } from './contexto-local'
import { ErroApi, interpretarErroApi } from './erro-api'
/**
 * Campo para configurar a origem/base da API por ambiente.
 * Defina VITE_API_BASE_URL no .env quando a API estiver publicada.
 * Sem configuração, o proxy de desenvolvimento usa a origem definida no vite.config.ts.
 */
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '')

let atorOperacional: string | null = null
let frenteOperacional: string | undefined
let geracaoContexto = 0
const requisicoes = new Set<AbortController>()
export function configurarAtorApi(id: string | null, frenteId?: string): void {
  if (atorOperacional !== id || frenteOperacional !== frenteId) {
    geracaoContexto++
    for (const controller of requisicoes) controller.abort()
  }
  configurarContextoLocal(id, frenteId)
  atorOperacional = id
  frenteOperacional = frenteId
}

function urlApi(caminho: string): string {
  return `${API_BASE_URL}/${caminho.replace(/^\/+/, '')}`
}

function respostaInvalida(
  status: number,
  detalhe = 'O servidor retornou uma resposta inválida. Tente novamente.',
): ErroApi {
  return new ErroApi(status, detalhe, 'INVALID_RESPONSE')
}

/** Cliente HTTP compartilhado. Caminhos são relativos a /api/v1/. */
async function executarRequisicao<T>(
  caminho: string,
  init: RequestInit,
  interpretar: (resposta: Response) => Promise<T>,
): Promise<T> {
  const contexto = geracaoContexto
  const controller = new AbortController()
  let expirou = false
  const timeout = setTimeout(() => {
    expirou = true
    controller.abort()
  }, 30000)
  const cancelar = () => controller.abort()
  if (init.signal?.aborted) controller.abort()
  init.signal?.addEventListener('abort', cancelar, { once: true })
  requisicoes.add(controller)
  try {
    const metodo = (init.method || 'GET').toUpperCase()
    const headers = new Headers(init.headers)
    if (atorOperacional) headers.set('X-Actor-Id', atorOperacional)
    if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json')
    }

    const resposta = await fetch(urlApi(caminho), {
      ...init,
      signal: controller.signal,
      method: metodo,
      headers,
      credentials: 'omit',
    })
    if (contexto !== geracaoContexto || controller.signal.aborted)
      throw new DOMException('Contexto substituído.', 'AbortError')
    if (!resposta.ok) {
      let corpo: unknown
      try {
        corpo = await resposta.json()
      } catch {
        /* O proxy pode responder sem JSON. */
      }
      throw interpretarErroApi(resposta.status, corpo)
    }

    const resultado = await interpretar(resposta)
    if (contexto !== geracaoContexto || controller.signal.aborted)
      throw new DOMException('Contexto substituído.', 'AbortError')
    if (!['GET', 'HEAD', 'OPTIONS'].includes(metodo)) registrarGravacaoApi()
    return resultado
  } catch (erro) {
    if (contexto !== geracaoContexto || init.signal?.aborted)
      throw new DOMException('Consulta cancelada.', 'AbortError')
    if (expirou)
      throw new ErroApi(
        0,
        'O servidor demorou para responder. Consulte o estado antes de reenviar.',
        'REQUEST_TIMEOUT',
      )
    if (erro instanceof TypeError)
      throw new ErroApi(
        0,
        'Não foi possível acessar o servidor. Verifique a conexão e tente novamente.',
        'NETWORK_UNAVAILABLE',
      )
    throw erro
  } finally {
    clearTimeout(timeout)
    requisicoes.delete(controller)
    init.signal?.removeEventListener('abort', cancelar)
  }
}

export async function requisitarApi<T>(caminho: string, init: RequestInit = {}): Promise<T> {
  return executarRequisicao(caminho, init, async (resposta) => {
    if (resposta.status === 204) return undefined as T
    const texto = await resposta.text()
    if (!texto.trim()) return undefined as T
    try {
      return JSON.parse(texto) as T
    } catch {
      throw respostaInvalida(resposta.status)
    }
  })
}

export async function requisitarArquivoApi(caminho: string, init: RequestInit = {}): Promise<Blob> {
  return executarRequisicao(caminho, init, (resposta) => {
    const tipo = resposta.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()
    if (tipo === 'text/html' || tipo === 'application/xhtml+xml')
      throw respostaInvalida(resposta.status)
    return resposta.blob()
  })
}

export type PaginaApi<T> = {
  itens: T[]
  total: number
  limite: number
  deslocamento: number
  temProxima: boolean
}
export async function requisitarPaginaApi<T>(
  caminho: string,
  init: RequestInit = {},
): Promise<PaginaApi<T>> {
  return executarRequisicao(caminho, init, async (resposta) => {
    function inteiro(cabecalho: string, minimo: number) {
      const texto = resposta.headers.get(cabecalho)
      const valor = texto === null ? NaN : Number(texto)
      if (!Number.isSafeInteger(valor) || valor < minimo)
        throw respostaInvalida(
          resposta.status,
          `Paginação inválida: ${cabecalho}. Atualize a consulta.`,
        )
      return valor
    }
    let itens: unknown
    try {
      itens = await resposta.json()
    } catch (erro) {
      if (erro instanceof SyntaxError) throw respostaInvalida(resposta.status)
      throw erro
    }
    if (!Array.isArray(itens))
      throw respostaInvalida(
        resposta.status,
        'A API não retornou uma lista paginada. Atualize a consulta.',
      )
    const temProxima = resposta.headers.get('X-Has-Next')
    if (temProxima !== 'true' && temProxima !== 'false')
      throw respostaInvalida(
        resposta.status,
        'Paginação inválida: X-Has-Next. Atualize a consulta.',
      )
    return {
      itens: itens as T[],
      total: inteiro('X-Total-Count', 0),
      limite: inteiro('X-Limit', 1),
      deslocamento: inteiro('X-Offset', 0),
      temProxima: temProxima === 'true',
    }
  })
}

export async function checkHealth(): Promise<void> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 5000)
  try {
    const response = await fetch(urlApi('health'), {
      signal: controller.signal,
      credentials: 'omit',
    })
    if (!response.ok) throw new Error('Resposta inesperada da API')
    const data: unknown = await response.json()
    if (
      typeof data !== 'object' ||
      data === null ||
      !('situacao' in data) ||
      data.situacao !== 'disponivel'
    ) {
      throw new Error('Resposta inesperada da API')
    }
  } finally {
    window.clearTimeout(timeout)
  }
}
