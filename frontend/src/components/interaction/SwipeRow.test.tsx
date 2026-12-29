import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import SwipeRow from './SwipeRow'

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
})
afterEach(() => vi.unstubAllGlobals())

function ponteiro(alvo: HTMLElement, tipo: string, x: number) {
  const evento = new MouseEvent(tipo, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: 100,
    button: 0,
  })
  Object.defineProperties(evento, { pointerId: { value: 1 }, pointerType: { value: 'mouse' } })
  fireEvent(alvo, evento)
}

async function renderizarQuadro() {
  await act(
    async () =>
      new Promise<void>((concluir) =>
        requestAnimationFrame(() => requestAnimationFrame(() => concluir())),
      ),
  )
}

describe('Limites do deslize dos cards', () => {
  it.each(['left', 'right'] as const)(
    'bloqueia o lado sem ações quando a direção é %s',
    async (direction) => {
      render(
        <SwipeRow
          direction={direction}
          fullSwipe={false}
          actions={[
            { id: 'edit', label: 'Editar' },
            { id: 'delete', label: 'Excluir' },
          ]}
        >
          <span>Inspeção</span>
        </SwipeRow>,
      )
      const conteudo = screen.getByText('Inspeção')
      const superficie = conteudo.parentElement!
      ponteiro(conteudo, 'pointerdown', 400)
      ponteiro(conteudo, 'pointermove', direction === 'left' ? 650 : 150)
      await renderizarQuadro()
      expect(superficie.style.transform).toBe('translateX(0px)')
      ponteiro(conteudo, 'pointerup', direction === 'left' ? 650 : 150)
      await renderizarQuadro()
      expect(superficie.style.transform).toBe('translateX(0px)')
    },
  )

  it.each(['left', 'right'] as const)(
    'limita a faixa às ações e permite fechar sem ultrapassar o início (%s)',
    async (direction) => {
      render(
        <SwipeRow
          direction={direction}
          fullSwipe={false}
          actionWidth={80}
          actions={[
            { id: 'edit', label: 'Editar' },
            { id: 'delete', label: 'Excluir' },
          ]}
        >
          <span>Inspeção</span>
        </SwipeRow>,
      )
      const conteudo = screen.getByText('Inspeção')
      const superficie = conteudo.parentElement!
      const destino = direction === 'left' ? -500 : 1300
      ponteiro(conteudo, 'pointerdown', 400)
      ponteiro(conteudo, 'pointermove', destino)
      await renderizarQuadro()
      expect(superficie.style.transform).toBe(
        direction === 'left' ? 'translateX(-160px)' : 'translateX(160px)',
      )
      ponteiro(conteudo, 'pointerup', destino)
      await renderizarQuadro()
      expect(screen.getByRole('button', { name: 'Editar' })).toBeInTheDocument()
      ponteiro(conteudo, 'pointerdown', 400)
      ponteiro(conteudo, 'pointermove', direction === 'left' ? 1300 : -500)
      await renderizarQuadro()
      expect(superficie.style.transform).toBe('translateX(0px)')
      ponteiro(conteudo, 'pointerup', direction === 'left' ? 1300 : -500)
    },
  )
})
