import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useFechamentoModal } from '../presentation/hooks/useFechamentoModal'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('mantém o diálogo durante a saída e ignora fechamento repetido', () => {
  vi.useFakeTimers()
  const concluir = vi.fn()
  const { result } = renderHook(() => useFechamentoModal(concluir))
  act(() => {
    result.current.fechar()
    result.current.fechar()
  })
  expect(result.current.classeModal).toContain('is-closing')
  act(() => vi.advanceTimersByTime(299))
  expect(concluir).not.toHaveBeenCalled()
  act(() => vi.advanceTimersByTime(1))
  expect(concluir).toHaveBeenCalledTimes(1)
})

it('fecha imediatamente com movimento reduzido', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  const concluir = vi.fn()
  const { result } = renderHook(() => useFechamentoModal(concluir))
  act(() => result.current.fechar())
  expect(concluir).toHaveBeenCalledOnce()
})

it('cancela a saída pendente quando o componente desmonta', () => {
  vi.useFakeTimers()
  const concluir = vi.fn()
  const { result, unmount } = renderHook(() => useFechamentoModal(concluir))
  act(() => result.current.fechar())
  unmount()
  act(() => vi.runAllTimers())
  expect(concluir).not.toHaveBeenCalled()
})
