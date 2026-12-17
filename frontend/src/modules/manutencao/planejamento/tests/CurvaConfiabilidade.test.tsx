import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { CurvaConfiabilidade } from '../presentation/components/CurvaConfiabilidade'
import * as reliability from '../domain/estimar-confiabilidade'

vi.mock('../../../../components/hooks/useAnimacaoGrafico', () => ({
  useAnimacaoGrafico: () => ({}),
}))
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function touch(element: Element, type: string, clientX: number) {
  const event = new Event(type, { bubbles: true })
  Object.assign(event, { clientX, pointerId: 1, pointerType: 'touch', button: 0, isPrimary: true })
  fireEvent(element, event)
}

it('agrupa movimentos de toque por frame, preserva o último valor e libera o arraste', () => {
  let frame: FrameRequestCallback = () => {}
  const request = vi.fn((callback: FrameRequestCallback) => {
    frame = callback
    return 1
  })
  vi.stubGlobal('requestAnimationFrame', request)
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  render(
    <CurvaConfiabilidade
      mtbf={100}
      equipamento=""
      equipamentos={[]}
      selecionarEquipamento={() => {}}
    />,
  )
  const chart = screen.getByRole('img', { name: /Confiabilidade de 100%/ })
  vi.spyOn(chart, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 920 } as DOMRect)
  const capture = vi.fn()
  Object.assign(chart, {
    setPointerCapture: capture,
    hasPointerCapture: () => true,
    releasePointerCapture: vi.fn(),
  })
  touch(chart, 'pointerdown', 66)
  touch(chart, 'pointermove', 260.5)
  touch(chart, 'pointermove', 455)
  expect(request).toHaveBeenCalledTimes(1)
  act(() => frame(16))
  expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', '12 horas')
  expect(capture).toHaveBeenCalledWith(1)
  touch(chart, 'pointerup', 844)
  expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', '24 horas')
})

it('cancela atualizações pendentes ao desmontar e mantém teclado imediato', () => {
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn(() => 17),
  )
  const cancel = vi.fn()
  vi.stubGlobal('cancelAnimationFrame', cancel)
  const view = render(
    <CurvaConfiabilidade
      mtbf={100}
      equipamento=""
      equipamentos={[]}
      selecionarEquipamento={() => {}}
    />,
  )
  const slider = screen.getByRole('slider')
  fireEvent.change(slider, { target: { value: '500' } })
  expect(slider).toHaveAttribute('aria-valuetext', '12 horas')
  touch(slider, 'pointerdown', 0)
  fireEvent.change(slider, { target: { value: '600' } })
  view.unmount()
  expect(cancel).toHaveBeenCalledWith(17)
})

it('consulta outra hora sem recalcular as curvas e invalida a geometria ao mudar o MTBF', () => {
  const calculate = vi.spyOn(reliability, 'estimarConfiabilidade')
  const props = { mtbf: 100, equipamento: '', equipamentos: [], selecionarEquipamento: () => {} }
  const view = render(<CurvaConfiabilidade {...props} />)
  const initial = calculate.mock.calls.length
  fireEvent.change(screen.getByRole('slider'), { target: { value: '500' } })
  expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', '12 horas')
  expect(calculate.mock.calls.length - initial).toBeLessThan(10)
  const afterInspection = calculate.mock.calls.length
  view.rerender(<CurvaConfiabilidade {...props} mtbf={200} />)
  expect(calculate.mock.calls.length - afterInspection).toBeGreaterThan(200)
})
