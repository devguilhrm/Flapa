import { act, renderHook } from '@testing-library/react'
import { MemoryRouter, useNavigate } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { usePageScrollReset } from './usePageScrollReset'

function Router({ children }: { children: ReactNode }) {
  return (
    <MemoryRouter
      initialEntries={['/checklist']}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      {children}
    </MemoryRouter>
  )
}

function montar() {
  return renderHook(
    () => {
      usePageScrollReset()
      return useNavigate()
    },
    { wrapper: Router },
  )
}

beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn())
  window.history.scrollRestoration = 'auto'
})
afterEach(() => vi.unstubAllGlobals())

describe('Rolagem ao carregar páginas', () => {
  it('começa no topo e volta ao topo em navegação, voltar, avançar e substituição de rota', () => {
    const { result } = montar()
    expect(window.history.scrollRestoration).toBe('manual')
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 0, left: 0, behavior: 'instant' })
    for (const destino of ['/equipamentos', -1, 1] as const) {
      vi.mocked(window.scrollTo).mockClear()
      act(() => {
        if (typeof destino === 'number') result.current(destino)
        else result.current(destino)
      })
      expect(window.scrollTo).toHaveBeenCalledOnce()
      expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'instant' })
    }
    vi.mocked(window.scrollTo).mockClear()
    act(() => result.current('/login', { replace: true }))
    expect(window.scrollTo).toHaveBeenCalledOnce()
  })

  it('reinicia a rolagem em nova navegação para a mesma URL e parâmetros diferentes', () => {
    const { result } = montar()
    for (const destino of ['/checklist', '/checklist?equipamentoId=2']) {
      vi.mocked(window.scrollTo).mockClear()
      act(() => result.current(destino))
      expect(window.scrollTo).toHaveBeenCalledOnce()
    }
  })

  it('não interfere na rolagem ao apenas atualizar o conteúdo da mesma página', () => {
    const { rerender } = montar()
    vi.mocked(window.scrollTo).mockClear()
    rerender()
    expect(window.scrollTo).not.toHaveBeenCalled()
  })

  it('cobre restauração pelo navegador e remove a prevenção ao desmontar', () => {
    const { unmount } = montar()
    vi.mocked(window.scrollTo).mockClear()
    act(() => window.dispatchEvent(new Event('pageshow')))
    expect(window.scrollTo).toHaveBeenCalledOnce()
    unmount()
    expect(window.history.scrollRestoration).toBe('auto')
    vi.mocked(window.scrollTo).mockClear()
    window.dispatchEvent(new Event('pageshow'))
    expect(window.scrollTo).not.toHaveBeenCalled()
  })
})
