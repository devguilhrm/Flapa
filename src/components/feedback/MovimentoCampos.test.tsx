import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { MovimentoCampos } from './MovimentoCampos'

function renderizarCampos(reduzido = false) {
  vi.stubGlobal('matchMedia', () => ({ matches: reduzido }))
  render(
    <>
      <MovimentoCampos />
      <form>
        <label>
          Nome
          <input required />
        </label>
        <label>
          Setor
          <select defaultValue="">
            <option value="">Escolha</option>
            <option value="oficina">Oficina</option>
          </select>
        </label>
      </form>
    </>,
  )
}

afterEach(() => vi.unstubAllGlobals())

it('aplica o tremor ao campo inválido e remove o estado de erro quando corrigido', () => {
  renderizarCampos()
  const campo = screen.getByRole('textbox', { name: 'Nome' })
  expect(campo).not.toBeValid()
  fireEvent.invalid(campo)
  expect(campo).toHaveClass('is-error', 'is-shaking')
  fireEvent.input(campo, { target: { value: 'Ana' } })
  expect(campo).toBeValid()
  expect(campo).not.toHaveClass('is-error')
})

it('anima a seleção sem tirar o foco do controle', () => {
  renderizarCampos()
  const setor = screen.getByRole('combobox', { name: 'Setor' })
  setor.focus()
  fireEvent.change(setor, { target: { value: 'oficina' } })
  expect(setor).toHaveFocus()
  expect(setor).toHaveClass('t-page-select')
})

it('mantém a indicação de erro com movimento reduzido', () => {
  renderizarCampos(true)
  const campo = screen.getByRole('textbox', { name: 'Nome' })
  fireEvent.invalid(campo)
  expect(campo).toHaveClass('is-error')
  expect(campo).not.toHaveClass('is-shaking')
  const setor = screen.getByRole('combobox', { name: 'Setor' })
  fireEvent.change(setor, { target: { value: 'oficina' } })
  expect(setor).not.toHaveClass('t-page-select')
})
