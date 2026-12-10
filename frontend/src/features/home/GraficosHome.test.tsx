import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useRef } from 'react'
import { useAnimacaoGrafico } from '../../components/hooks/useAnimacaoGrafico'
import { PainelConclusoes } from '../../modules/indicadores/conclusoes/presentation/components/PainelConclusoes'
import { analisarConclusoes } from '../../modules/indicadores/conclusoes/domain/regras'

afterEach(() => vi.unstubAllGlobals())

function preferencia(reduzido: boolean) {
  const listeners: (() => void)[] = []
  const media = {
    matches: reduzido,
    addEventListener: (_: string, callback: () => void) => listeners.push(callback),
    removeEventListener: vi.fn(),
  }
  vi.stubGlobal('matchMedia', () => media)
  return { media, listeners }
}

function GraficoTeste({ desenhar }: { desenhar: (finalizar: () => void) => void }) {
  const raiz = useRef<HTMLDivElement>(null)
  const animacao = useAnimacaoGrafico(raiz, 'dados-1', desenhar)
  return (
    <div ref={raiz} data-testid="grafico">
      <button disabled={animacao.reduzido} onClick={animacao.reproduzir}>
        Reproduzir
      </button>
    </div>
  )
}

describe('Movimento dos gráficos', () => {
  it('espera a entrada na tela e permite reproduzir novamente', () => {
    preferencia(false)
    let observar: IntersectionObserverCallback
    const desconectar = vi.fn()
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: IntersectionObserverCallback) {
          observar = callback
        }
        observe = vi.fn()
        disconnect = desconectar
      },
    )
    const desenhar = vi.fn((finalizar: () => void) => finalizar())
    render(<GraficoTeste desenhar={desenhar} />)
    expect(desenhar).not.toHaveBeenCalled()
    expect(screen.getByTestId('grafico')).toHaveAttribute('data-animacao', 'aguardando')
    act(() =>
      observar([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver),
    )
    expect(desenhar).toHaveBeenCalledTimes(1)
    expect(desconectar).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Reproduzir' }))
    expect(desenhar).toHaveBeenCalledTimes(2)
  })

  it('encerra o movimento e desabilita replay quando a preferência muda', () => {
    const { media, listeners } = preferencia(false)
    vi.stubGlobal('IntersectionObserver', undefined)
    const desenhar = vi.fn()
    render(<GraficoTeste desenhar={desenhar} />)
    expect(screen.getByTestId('grafico')).toHaveAttribute('data-animacao', 'ativa')
    act(() => {
      media.matches = true
      listeners.forEach((listener) => listener())
    })
    expect(screen.getByTestId('grafico')).toHaveAttribute('data-animacao', 'concluida')
    expect(screen.getByRole('button', { name: 'Reproduzir' })).toBeDisabled()
  })

  it('preserva totais e mostra cada dia do mês com consulta detalhada oculta', () => {
    preferencia(true)
    const serie = Array.from({ length: 30 }, (_, indice) => ({
      dia: `2026-11-${String(indice + 1).padStart(2, '0')}`,
      rotulo: `${String(indice + 1).padStart(2, '0')}/11`,
      valor: indice + 1,
    }))
    render(
      <PainelConclusoes
        analise={analisarConclusoes(serie, [], [], [], '', new Date('2026-11-30T12:00:00-03:00'))}
        periodo={{ tipo: '30' }}
        aoMudarPeriodo={() => {}}
      />,
    )
    const barras = within(screen.getByRole('group', { name: 'Inspeções concluídas por dia' }))
    expect(barras.getAllByRole('button')).toHaveLength(30)
    expect(barras.getByRole('button', { name: '01/11: 1 conclusões' })).toBeInTheDocument()
    expect(barras.getByRole('button', { name: '30/11: 30 conclusões' })).toBeInTheDocument()
    expect(screen.getByText('465')).toBeInTheDocument()
    expect(screen.queryByText('Consultar valores por dia')).not.toBeInTheDocument()
  })
})
