import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FiltrosEquipamentos } from '../../../../features/equipamentos/components/pages/filtros/FiltrosEquipamentos'
import { filtrosVazios } from '../domain/filtros'

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false })),
  )
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.setAttribute('open', '')
    },
  })
  Object.defineProperty(HTMLDialogElement.prototype, 'close', {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.removeAttribute('open')
    },
  })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function abrir(busca = '') {
  const aoAplicar = vi.fn()
  const aoFechar = vi.fn()
  const tela = render(
    <FiltrosEquipamentos
      equipamentos={[]}
      busca={busca}
      filtros={filtrosVazios}
      aoAplicar={aoAplicar}
      aoFechar={aoFechar}
    />,
  )
  const botao = screen.getByRole('button', { name: 'Aplicar filtros' })
  return { ...tela, botao, aoAplicar, aoFechar }
}

const avancar = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms)
  })

describe('Feedback de seleção dos filtros', () => {
  it('recusa vazio mesmo com busca externa e mantém vermelho por dois segundos após o tremor', () => {
    const { botao, aoAplicar, aoFechar } = abrir('escavadeira')
    fireEvent.click(botao)
    expect(botao).toHaveClass('is-error', 'is-shaking')
    expect(botao).toHaveAccessibleDescription('Selecione pelo menos um filtro para aplicar.')
    expect(screen.getByRole('alert').parentElement).toBe(botao.parentElement)
    avancar(280)
    expect(botao).not.toHaveClass('is-shaking')
    avancar(1999)
    expect(botao).toHaveClass('is-error')
    avancar(1)
    expect(botao).not.toHaveClass('is-error')
    expect(botao.querySelector('.t-success-check')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.queryByText('Filtros aplicados')).not.toBeInTheDocument()
    avancar(600)
    expect(botao.querySelector('.t-success-check')).not.toBeInTheDocument()
    expect(aoAplicar).not.toHaveBeenCalled()
    expect(aoFechar).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('reinicia o prazo a cada tentativa vazia sem acumular recuperações', () => {
    const { botao } = abrir()
    fireEvent.click(botao)
    avancar(1000)
    fireEvent.click(botao)
    avancar(1280)
    expect(botao).toHaveClass('is-error')
    avancar(999)
    expect(botao).toHaveClass('is-error')
    avancar(1)
    expect(botao).not.toHaveClass('is-error')
  })

  it.each([
    ['Situação cadastral', 'ativos'],
    ['De', '2026-12-01'],
    ['Até', '2026-12-31'],
  ])(
    'limpa o erro ao selecionar %s e permite aplicação sem interferência dos prazos antigos',
    (campo, valor) => {
      const { botao, aoAplicar, aoFechar } = abrir()
      fireEvent.click(botao)
      fireEvent.change(screen.getByLabelText(campo), { target: { value: valor } })
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(botao).not.toHaveClass('is-error', 'is-shaking')
      fireEvent.click(botao)
      fireEvent.click(botao)
      avancar(250)
      expect(aoAplicar).toHaveBeenCalledTimes(1)
      expect(screen.getByText('Filtros aplicados')).toBeInTheDocument()
      avancar(4000)
      expect(aoFechar).toHaveBeenCalledTimes(1)
      expect(botao.querySelector('.t-success-check')).not.toBeInTheDocument()
    },
  )

  it('recusa aplicação após limpar todos os critérios do rascunho', () => {
    const { botao, aoAplicar } = abrir()
    fireEvent.change(screen.getByLabelText('Situação cadastral'), { target: { value: 'ativos' } })
    fireEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }))
    fireEvent.click(botao)
    expect(screen.getByRole('alert')).toHaveTextContent('Selecione pelo menos um filtro')
    expect(aoAplicar).not.toHaveBeenCalled()
  })

  it('preserva a mensagem e o prazo vermelho sem tremor para movimento reduzido', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: true })),
    )
    const { botao } = abrir()
    fireEvent.click(botao)
    expect(botao).toHaveClass('is-error')
    expect(botao).not.toHaveClass('is-shaking')
    avancar(1999)
    expect(botao).toHaveClass('is-error')
    avancar(1)
    expect(botao).not.toHaveClass('is-error')
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })

  it('cancela temporizadores ao desmontar durante o erro', () => {
    const { botao, unmount, aoAplicar, aoFechar } = abrir()
    const agendar = vi.spyOn(globalThis, 'setTimeout')
    const cancelar = vi.spyOn(globalThis, 'clearTimeout')
    fireEvent.click(botao)
    const prazosErro = agendar.mock.calls.flatMap((chamada, indice) =>
      chamada[1] === 280 || chamada[1] === 2280 ? [agendar.mock.results[indice].value] : [],
    )
    expect(prazosErro).toHaveLength(2)
    unmount()
    for (const prazo of prazosErro)
      expect(cancelar.mock.calls.some(([cancelado]) => cancelado === prazo)).toBe(true)
    avancar(5000)
    expect(aoAplicar).not.toHaveBeenCalled()
    expect(aoFechar).not.toHaveBeenCalled()
  })
})
