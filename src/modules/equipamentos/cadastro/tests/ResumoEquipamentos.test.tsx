import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ResumoEquipamentos } from '../presentation/components/ResumoEquipamentos'

function preferenciaMovimento(reduzido = false) {
  const consulta = { matches: reduzido, addEventListener: vi.fn(), removeEventListener: vi.fn() }
  vi.stubGlobal('matchMedia', () => consulta)
  return consulta
}

function numerosVisuais(container: HTMLElement) {
  return [...container.querySelectorAll('strong > [aria-hidden]')].map(
    (elemento) => elemento.textContent,
  )
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Entrada dos resumos de equipamentos', () => {
  it('parte de zero, conta em etapas e termina nos totais sem reiniciar após atualização', () => {
    preferenciaMovimento()
    vi.useFakeTimers()
    const { container, rerender } = render(<ResumoEquipamentos cadastrados={3} ativos={2} />)
    expect(numerosVisuais(container)).toEqual(['0', '0', '0'])
    act(() => vi.advanceTimersByTime(100))
    expect(numerosVisuais(container)).toEqual(['1', '0', '0'])
    act(() => vi.advanceTimersByTime(150))
    expect(numerosVisuais(container)).toEqual(['2', '1', '0'])
    act(() => vi.advanceTimersByTime(150))
    expect(numerosVisuais(container)).toEqual(['2', '1', '0'])
    act(() => vi.advanceTimersByTime(600))
    expect(numerosVisuais(container)).toEqual(['3', '2', '1'])
    rerender(<ResumoEquipamentos cadastrados={4} ativos={3} />)
    expect(numerosVisuais(container)).toEqual(['4', '3', '1'])
  })

  it('oferece o total final aos leitores de tela durante a contagem', () => {
    preferenciaMovimento()
    const { container } = render(<ResumoEquipamentos cadastrados={3} ativos={2} />)
    expect(numerosVisuais(container)).toEqual(['0', '0', '0'])
    expect(
      [...container.querySelectorAll('.equip-numero-acessivel')].map(
        (elemento) => elemento.textContent,
      ),
    ).toEqual(['3', '2', '1'])
    expect(screen.getByRole('region', { name: 'Resumo de equipamentos' })).toBeInTheDocument()
  })

  it('mostra os totais imediatamente com movimento reduzido, inclusive frota vazia', () => {
    preferenciaMovimento(true)
    const { container, rerender } = render(<ResumoEquipamentos cadastrados={3} ativos={2} />)
    expect(numerosVisuais(container)).toEqual(['3', '2', '1'])
    rerender(<ResumoEquipamentos cadastrados={0} ativos={0} />)
    expect(numerosVisuais(container)).toEqual(['0', '0', '0'])
  })

  it('interrompe os quadros ao ativar movimento reduzido e limpa os recursos ao sair', () => {
    const preferencia = preferenciaMovimento()
    const cancelar = vi.spyOn(window, 'cancelAnimationFrame')
    const { container, unmount } = render(<ResumoEquipamentos cadastrados={3} ativos={2} />)
    const alterar = preferencia.addEventListener.mock.calls[0][1] as (evento: {
      matches: boolean
    }) => void
    act(() => alterar({ matches: true }))
    expect(numerosVisuais(container)).toEqual(['3', '2', '1'])
    expect(cancelar).toHaveBeenCalled()
    unmount()
    expect(preferencia.removeEventListener).toHaveBeenCalledWith('change', alterar)
  })
})
