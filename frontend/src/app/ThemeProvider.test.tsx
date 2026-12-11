import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AlternadorTema } from '../components/theme/AlternadorTema'
import { TemaProvider } from './ThemeProvider'

function renderizar() {
  return render(
    <TemaProvider>
      <AlternadorTema />
    </TemaProvider>,
  )
}

beforeEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset.tema
})
afterEach(() => vi.restoreAllMocks())

describe('Tema da aplicação', () => {
  it('inicia claro e alterna com mouse e teclado', async () => {
    const usuario = userEvent.setup()
    renderizar()
    expect(document.documentElement).toHaveAttribute('data-tema', 'claro')
    await usuario.click(screen.getByRole('button', { name: 'Ativar modo escuro' }))
    expect(document.documentElement).toHaveAttribute('data-tema', 'escuro')
    expect(localStorage.getItem('flapa-tema-escuro')).toBe('true')
    await usuario.keyboard(' ')
    expect(document.documentElement).toHaveAttribute('data-tema', 'claro')
    expect(localStorage.getItem('flapa-tema-escuro')).toBe('false')
  })

  it('respeita a preferência legada e restaura a seleção clara', async () => {
    const usuario = userEvent.setup()
    localStorage.setItem('flapa-tema-escuro', 'true')
    const pagina = renderizar()
    expect(document.documentElement).toHaveAttribute('data-tema', 'escuro')
    await usuario.click(screen.getByRole('button', { name: 'Ativar modo claro' }))
    pagina.unmount()
    renderizar()
    expect(document.documentElement).toHaveAttribute('data-tema', 'claro')
    expect(screen.getByRole('button', { name: 'Ativar modo escuro' })).toBeInTheDocument()
  })

  it('acompanha a seleção de outra aba e a limpeza de preferências', () => {
    renderizar()
    fireEvent(window, new StorageEvent('storage', { key: 'flapa-tema-escuro', newValue: 'true' }))
    expect(document.documentElement).toHaveAttribute('data-tema', 'escuro')
    fireEvent(window, new StorageEvent('storage', { key: 'outra-chave', newValue: 'false' }))
    expect(document.documentElement).toHaveAttribute('data-tema', 'escuro')
    fireEvent(window, new StorageEvent('storage', { key: null, newValue: null }))
    expect(document.documentElement).toHaveAttribute('data-tema', 'claro')
  })

  it('permite alternar quando o armazenamento está indisponível', async () => {
    const usuario = userEvent.setup()
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Bloqueado')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Bloqueado')
    })
    renderizar()
    await usuario.click(screen.getByRole('button', { name: 'Ativar modo escuro' }))
    expect(document.documentElement).toHaveAttribute('data-tema', 'escuro')
  })
})
