import { useEffect, useRef } from 'react'

/** Começa a rolar no próximo quadro e confirma o destino após a expansão da consulta. */
export function useRolagemFiltros(criterios: string) {
  const painel = useRef<HTMLElement>(null)
  const anteriores = useRef(criterios)

  useEffect(() => {
    const mudou = criterios !== anteriores.current
    anteriores.current = criterios
    if (!mudou) return
    const reduzido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const area = painel.current?.closest('.t-resize')
    const duracoes = area ? getComputedStyle(area).transitionDuration.split(',') : []
    const duracao = Math.max(
      0,
      ...duracoes.map(
        (valor) => (Number.parseFloat(valor) || 0) * (valor.trim().endsWith('ms') ? 1 : 1000),
      ),
    )
    const rolar = () =>
      window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: reduzido ? 'instant' : 'smooth',
      })
    const ajustarFinal = () => {
      const documento = document.documentElement
      if (documento.scrollHeight - documento.clientHeight - window.scrollY > 1) {
        window.scrollTo({ top: documento.scrollHeight, behavior: 'instant' })
      }
    }
    if (reduzido) rolar()
    const quadro = reduzido ? undefined : window.requestAnimationFrame(rolar)
    const timer = reduzido
      ? undefined
      : window.setTimeout(() => {
          document.addEventListener('scrollend', ajustarFinal, { once: true })
          rolar()
        }, duracao + 50)
    return () => {
      if (quadro !== undefined) window.cancelAnimationFrame(quadro)
      if (timer !== undefined) window.clearTimeout(timer)
      document.removeEventListener('scrollend', ajustarFinal)
    }
  }, [criterios])

  return painel
}
