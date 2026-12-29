import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import SwipeRow from '../../../../components/interaction/SwipeRow'

afterEach(() => vi.unstubAllGlobals())

it('mantém a linha quando a ação exige confirmação em vez de dispensar o registro', async () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  const confirmar = vi.fn()
  render(
    <SwipeRow
      actions={[{ id: 'cancel', label: 'Cancelar programação', dismiss: false }]}
      onCommit={confirmar}
    >
      <span>Programação preservada</span>
    </SwipeRow>,
  )
  const usuario = userEvent.setup()
  screen.getByRole('button', { name: 'Mostrar ações' }).focus()
  await usuario.keyboard('{ArrowLeft}')
  await usuario.click(screen.getByRole('button', { name: 'Cancelar programação' }))
  await waitFor(() => expect(confirmar).toHaveBeenCalledOnce())
  expect(screen.getByText('Programação preservada').closest('.swipe-row')).toHaveAttribute(
    'data-phase',
    'idle',
  )
})
