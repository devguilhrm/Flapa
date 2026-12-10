/**
 * Campo para configurar a origem/base da API por ambiente.
 * Defina VITE_API_BASE_URL no .env quando a API estiver publicada.
 * Sem configuração, o Vite encaminha /api para Django em localhost:8000.
 */
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '')

type ErroApi = Error & { status?: number; code?: string; fields?: Record<string, string[]> }

function urlApi(caminho: string): string {
  return `${API_BASE_URL}/${caminho.replace(/^\/+/, '')}`
}

function tokenCsrf(): string | undefined {
  if (typeof document === 'undefined') return undefined
  const cookie = document.cookie.split('; ').find((parte) => parte.startsWith('csrftoken='))
  return cookie ? decodeURIComponent(cookie.slice('csrftoken='.length)) : undefined
}

/** Cliente HTTP compartilhado. Caminhos são relativos a /api/v1/. */
export async function requisitarApi<T>(caminho: string, init: RequestInit = {}): Promise<T> {
  const metodo = (init.method || 'GET').toUpperCase()
  const headers = new Headers(init.headers)
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (!['GET', 'HEAD', 'OPTIONS', 'TRACE'].includes(metodo)) {
    const csrf = tokenCsrf()
    if (csrf) headers.set('X-CSRFToken', csrf)
  }

  const resposta = await fetch(urlApi(caminho), {
    ...init,
    method: metodo,
    headers,
    credentials: 'include',
  })
  if (!resposta.ok) {
    let detalhe = `A API respondeu com erro (${resposta.status}).`
    let erroApi: ErroApi = new Error(detalhe)
    try {
      const corpo: unknown = await resposta.json()
      if (typeof corpo === 'object' && corpo !== null) {
        const dados = corpo as { detail?: unknown; code?: unknown; fields?: unknown }
        if (typeof dados.detail === 'string') detalhe = dados.detail
        erroApi.message = detalhe
        if (typeof dados.code === 'string') erroApi.code = dados.code
        if (typeof dados.fields === 'object' && dados.fields !== null)
          erroApi.fields = dados.fields as Record<string, string[]>
      }
    } catch {
      /* Respostas de proxy podem não conter JSON. */
    }
    erroApi.status = resposta.status
    throw erroApi
  }
  if (resposta.status === 204) return undefined as T
  return (await resposta.json()) as T
}

export async function checkHealth(): Promise<void> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 5000)
  try {
    const response = await fetch(urlApi('health/'), {
      signal: controller.signal,
      credentials: 'include',
    })
    if (!response.ok) throw new Error('Resposta inesperada da API')
    const data: unknown = await response.json()
    if (typeof data !== 'object' || data === null || !('status' in data) || data.status !== 'ok') {
      throw new Error('Resposta inesperada da API')
    }
  } finally {
    window.clearTimeout(timeout)
  }
}
