import { createScope, type Scope } from 'animejs'
import { useLayoutEffect, useRef, useState, type RefObject } from 'react'

/** Cada conjunto de dados anima quando fica visível. Replay usa o mesmo ciclo. */
export function useAnimacaoGrafico(
  raiz: RefObject<HTMLDivElement | null>,
  assinatura: string,
  desenhar: (finalizar: () => void) => void,
) {
  const desenhoAtual = useRef(desenhar)
  desenhoAtual.current = desenhar
  const jaVisivel = useRef(false)
  const [reproducao, definirReproducao] = useState(0)
  const [reduzido, definirReduzido] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  // Prepara o estado inicial antes da pintura, inclusive ao trocar filtros.
  useLayoutEffect(() => {
    const elemento = raiz.current
    if (!elemento) return
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    let scope: Scope | undefined
    let observador: IntersectionObserver | undefined
    let iniciou = false

    const finalizar = () => {
      elemento.dataset.animacao = 'concluida'
    }
    const restaurar = () => {
      scope?.revert()
      scope = undefined
      finalizar()
    }
    const iniciar = () => {
      if (iniciou) return
      observador?.disconnect()
      iniciou = true
      jaVisivel.current = true
      elemento.dataset.animacao = 'ativa'
      scope = createScope({ root: raiz }).add(() => desenhoAtual.current(finalizar))
    }
    const observar = () => {
      if (media.matches) {
        finalizar()
        return
      }
      if (jaVisivel.current || reproducao > 0 || typeof IntersectionObserver === 'undefined') {
        iniciar()
        return
      }
      elemento.dataset.animacao = 'aguardando'
      observador = new IntersectionObserver(
        (entradas) => {
          if (entradas.some((entrada) => entrada.isIntersecting)) iniciar()
        },
        { threshold: 0.2 },
      )
      observador.observe(elemento)
    }
    const preferencia = () => {
      definirReduzido(media.matches)
      if (media.matches) {
        observador?.disconnect()
        restaurar()
      } else if (!iniciou) observar()
    }
    definirReduzido(media.matches)
    observar()
    media.addEventListener('change', preferencia)
    return () => {
      media.removeEventListener('change', preferencia)
      observador?.disconnect()
      restaurar()
    }
  }, [assinatura, reproducao, raiz])

  return { reduzido, reproduzir: () => definirReproducao((atual) => atual + 1) }
}
