import { renderHook } from '@testing-library/react'
import { createElement, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { useInspecoes } from '../presentation/hooks/useInspecoes'

beforeEach(() => localStorage.clear())

describe('Lógica de inspeções', () => {
  it('consolida registros e ocorrências do dispositivo', () => {
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(MemoryRouter, {}, children)
    const { result } = renderHook(() => useInspecoes(), { wrapper })
    expect(result.current.contagens.total).toBe(4)
    expect(result.current.contagensNC.criticas).toBe(1)
  })

  it('abre o tratamento identificado pela navegação da home', () => {
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(
        MemoryRouter,
        {
          initialEntries: ['/inspecoes?aba=nao-conformidades&ocorrencia=nc-001'],
        },
        children,
      )
    const { result } = renderHook(() => useInspecoes(), { wrapper })
    expect(result.current.abaAtiva).toBe('nao-conformidades')
    expect(result.current.idExpandido).toBe('nc-001')
  })
})
