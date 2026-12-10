import { useEffect, useRef, useState } from 'react'

export function useTelaCheiaAgenda() {
  const raiz = useRef<HTMLElement>(null)
  const gatilho = useRef<HTMLButtonElement>(null)
  const nativa = useRef(false)
  const emTransicao = useRef(false)
  const posicaoAnterior = useRef({ x: 0, y: 0 })
  const [ativa, definirAtiva] = useState(false)
  const [erro, definirErro] = useState('')

  async function sair() {
    if (document.fullscreenElement === raiz.current && document.exitFullscreen) {
      try {
        await document.exitFullscreen()
      } catch {
        definirErro('Pressione Esc para sair da tela cheia.')
        return
      }
    }
    definirAtiva(false)
  }

  async function alternar() {
    if (emTransicao.current) return
    emTransicao.current = true
    definirErro('')
    try {
      if (ativa) {
        await sair()
        return
      }
      posicaoAnterior.current = { x: window.scrollX, y: window.scrollY }
      definirAtiva(true)
      // A janela expandida também funciona onde a API nativa não está disponível ou é recusada.
      if (raiz.current?.requestFullscreen) {
        try {
          await raiz.current.requestFullscreen()
        } catch {
          nativa.current = false
        }
      }
    } finally {
      emTransicao.current = false
    }
  }

  useEffect(() => {
    function sincronizar() {
      if (document.fullscreenElement === raiz.current) nativa.current = true
      else if (nativa.current) {
        nativa.current = false
        definirAtiva(false)
      }
    }
    document.addEventListener('fullscreenchange', sincronizar)
    return () => document.removeEventListener('fullscreenchange', sincronizar)
  }, [])

  useEffect(() => {
    if (!ativa || !raiz.current) return
    const overflowHtml = document.documentElement.style.overflow
    const overflowBody = document.body.style.overflow
    const posicao = posicaoAnterior.current
    const externos = new Map<HTMLElement, string | null>()
    let ramo: HTMLElement | null = raiz.current
    while (ramo?.parentElement) {
      for (const irmao of ramo.parentElement.children) {
        if (irmao !== ramo && irmao instanceof HTMLElement) {
          externos.set(irmao, irmao.getAttribute('inert'))
          irmao.setAttribute('inert', '')
        }
      }
      ramo = ramo.parentElement
    }
    document.documentElement.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'
    function escapar(evento: KeyboardEvent) {
      if (evento.key !== 'Escape' || evento.defaultPrevented || document.fullscreenElement) return
      if (
        document.querySelector('dialog[open]') ||
        (evento.target instanceof Element &&
          evento.target.closest(
            '[aria-expanded="true"], .equipe-sugestoes[data-aberto="true"], .equipe-mover',
          ))
      )
        return
      definirAtiva(false)
    }
    document.addEventListener('keydown', escapar)
    return () => {
      document.removeEventListener('keydown', escapar)
      for (const [elemento, anterior] of externos) {
        if (anterior === null) elemento.removeAttribute('inert')
        else elemento.setAttribute('inert', anterior)
      }
      document.documentElement.style.overflow = overflowHtml
      document.body.style.overflow = overflowBody
      window.scrollTo(posicao.x, posicao.y)
      if (gatilho.current?.isConnected) gatilho.current.focus({ preventScroll: true })
    }
  }, [ativa])

  return { raiz, gatilho, ativa, alternar, erro }
}
