import { useLayoutEffect, useRef } from 'react'
import { render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useAnimacaoGrafico } from './useAnimacaoGrafico'

afterEach(() => vi.unstubAllGlobals())

it('prepara o gráfico antes da pintura e reinicia filtros sem esperar outro observador', () => {
  let aoObservar: IntersectionObserverCallback = () => {}
  const observar = vi.fn()
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: IntersectionObserverCallback) {
        aoObservar = callback
      }
      observe = observar
      disconnect = vi.fn()
    },
  )
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  const estados: Array<string | undefined> = []
  const desenhar = vi.fn()
  function Grafico({ filtro }: { filtro: string }) {
    const raiz = useRef<HTMLDivElement>(null)
    useAnimacaoGrafico(raiz, filtro, desenhar)
    useLayoutEffect(() => {
      estados.push(raiz.current?.dataset.animacao)
    }, [filtro])
    return <div ref={raiz} />
  }
  const tela = render(<Grafico filtro="todos" />)
  expect(estados).toEqual(['aguardando'])
  aoObservar([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver)
  expect(desenhar).toHaveBeenCalledTimes(1)
  tela.rerender(<Grafico filtro="equipamento" />)
  expect(estados.at(-1)).toBe('ativa')
  expect(desenhar).toHaveBeenCalledTimes(2)
  tela.rerender(<Grafico filtro="todos" />)
  expect(desenhar).toHaveBeenCalledTimes(3)
  expect(observar).toHaveBeenCalledTimes(1)
})
