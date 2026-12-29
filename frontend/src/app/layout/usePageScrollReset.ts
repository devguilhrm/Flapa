import { useLayoutEffect } from 'react'
import { useLocation } from 'react-router-dom'

function scrollToStart() {
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
}

/** Cada navegação começa no topo, inclusive ao voltar e avançar no histórico. */
export function usePageScrollReset() {
  const { key } = useLocation()

  useLayoutEffect(() => {
    const previousRestoration = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    // pageshow também cobre uma página recuperada do cache de navegação do navegador.
    window.addEventListener('pageshow', scrollToStart)
    return () => {
      window.history.scrollRestoration = previousRestoration
      window.removeEventListener('pageshow', scrollToStart)
    }
  }, [])

  useLayoutEffect(scrollToStart, [key])
}
