import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { AccordionSelect } from './AccordionSelect'

it('abre com Accordion, seleciona por teclado e fecha com Escape ou clique externo', async () => {
  const user = userEvent.setup()
  const onChange = vi.fn()
  render(
    <>
      <AccordionSelect
        label="Problema"
        emptyLabel="Todos os problemas"
        value=""
        options={['Freios', 'Pneus']}
        onChange={onChange}
      />
      <button>Fora</button>
    </>,
  )
  const select = screen.getByRole('combobox', { name: 'Problema' })
  expect(select).toHaveAttribute('aria-expanded', 'false')
  expect(screen.queryByRole('option')).not.toBeInTheDocument()
  select.focus()
  await user.keyboard('{ArrowDown}{ArrowDown}{Enter}')
  expect(onChange).toHaveBeenCalledWith('Freios')
  expect(select).toHaveAttribute('aria-expanded', 'false')
  expect(select).toHaveFocus()
  await user.click(select)
  expect(screen.getByRole('listbox', { name: 'Problema' })).toBeInTheDocument()
  await user.keyboard('{Escape}')
  expect(select).toHaveAttribute('aria-expanded', 'false')
  await user.click(select)
  await user.click(screen.getByRole('option', { name: 'Todos os problemas' }))
  expect(onChange).toHaveBeenLastCalledWith('')
  await user.click(select)
  await user.click(screen.getByRole('button', { name: 'Fora' }))
  expect(select).toHaveAttribute('aria-expanded', 'false')
})

it('permite buscar por texto, usar Home/End e sair com Tab', async () => {
  const user = userEvent.setup()
  const onChange = vi.fn()
  render(
    <>
      <AccordionSelect
        label="Problema"
        emptyLabel="Todos os problemas"
        value="Freios"
        options={['Freios', 'Pneus']}
        onChange={onChange}
      />
      <button>Depois</button>
    </>,
  )
  const select = screen.getByRole('combobox', { name: 'Problema' })
  select.focus()
  await user.keyboard('p{Enter}')
  expect(onChange).toHaveBeenLastCalledWith('Pneus')
  await user.keyboard('{ArrowDown}{Home}{Enter}')
  expect(onChange).toHaveBeenLastCalledWith('')
  await user.keyboard('{ArrowDown}{End}{Enter}')
  expect(onChange).toHaveBeenLastCalledWith('Pneus')
  await user.click(select)
  await user.tab()
  expect(select).toHaveAttribute('aria-expanded', 'false')
  expect(screen.getByRole('button', { name: 'Depois' })).toHaveFocus()
})
