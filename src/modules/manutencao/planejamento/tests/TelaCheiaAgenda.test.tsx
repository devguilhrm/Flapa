import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PainelDisponibilidade } from '../presentation/components/PainelDisponibilidade'

const propriedades = {
  ordens: [],
  inspecoes: [],
  mover: () => true,
  agendar: () => true,
  remover: () => true,
  aoAtualizar: () => {},
}
const descritorFullscreen = Object.getOwnPropertyDescriptor(document, 'fullscreenElement')
const descritorSair = Object.getOwnPropertyDescriptor(document, 'exitFullscreen')

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  if (descritorFullscreen) Object.defineProperty(document, 'fullscreenElement', descritorFullscreen)
  else Reflect.deleteProperty(document, 'fullscreenElement')
  if (descritorSair) Object.defineProperty(document, 'exitFullscreen', descritorSair)
  else Reflect.deleteProperty(document, 'exitFullscreen')
})

describe('cronograma em tela cheia', () => {
  it('recolhe a agenda inteira e preserva filtros e rascunho ao expandir', async () => {
    const usuario = userEvent.setup()
    render(<PainelDisponibilidade {...propriedades} />)
    await usuario.selectOptions(screen.getByLabelText('Responsável'), 'ordem:ana')
    await usuario.type(screen.getByLabelText('Equipamento'), 'Escavadeira 203')
    const recolher = screen.getByRole('button', { name: 'Recolher agenda' })
    expect(recolher).toHaveAttribute('aria-expanded', 'true')
    await usuario.click(recolher)
    expect(screen.getByRole('heading', { name: 'Agenda da equipe' })).toBeVisible()
    expect(screen.queryByRole('combobox', { name: 'Responsável' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Agendar ordem' })).not.toBeInTheDocument()
    const expandir = screen.getByRole('button', { name: 'Expandir agenda' })
    expect(expandir).toHaveAttribute('aria-expanded', 'false')
    const alvo = document.getElementById(expandir.getAttribute('aria-controls')!)
    expect(alvo).not.toBeVisible()
    await usuario.click(expandir)
    expect(screen.getByLabelText('Responsável')).toHaveValue('ordem:ana')
    expect(screen.getByLabelText('Equipamento')).toHaveValue('Escavadeira 203')
    expect(alvo).toBeVisible()
  })

  it('reabre a agenda recolhida ao reservar ou entrar em tela cheia', async () => {
    const usuario = userEvent.setup()
    render(<PainelDisponibilidade {...propriedades} />)
    screen.getByLabelText('Mantenedor').closest('form')!.scrollIntoView = vi.fn()
    await usuario.click(screen.getByRole('button', { name: 'Recolher agenda' }))
    await usuario.click(screen.getByRole('button', { name: 'Reservar horário' }))
    expect(screen.getByLabelText('Mantenedor')).toHaveFocus()
    await usuario.click(screen.getByRole('button', { name: 'Recolher agenda' }))
    await usuario.click(screen.getByRole('button', { name: 'Tela cheia' }))
    expect(screen.getByLabelText('Responsável')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Expandir agenda' })).not.toBeInTheDocument()
  })

  it('expande sem API nativa, isola o fundo e preserva filtros e foco ao sair por Esc', async () => {
    const usuario = userEvent.setup()
    render(
      <>
        <button type="button">Fora da agenda</button>
        <PainelDisponibilidade {...propriedades} />
      </>,
    )
    const externo = screen.getByRole('button', { name: 'Fora da agenda' })
    await usuario.selectOptions(screen.getByLabelText('Responsável'), 'ordem:ana')
    await usuario.click(screen.getByRole('button', { name: 'Tela cheia' }))
    expect(screen.getByRole('button', { name: 'Sair da tela cheia' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(externo).toHaveAttribute('inert')
    expect(document.body.style.overflow).toBe('hidden')
    expect(screen.getByLabelText('Ir para horário')).toBeInTheDocument()
    await usuario.click(
      screen.getAllByRole('button', { name: 'Profissionais disponíveis das 08:00–09:00' })[0],
    )
    await usuario.keyboard('{Escape}')
    expect(
      screen.queryByRole('region', { name: 'Sugestões de profissionais' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sair da tela cheia' })).toBeInTheDocument()
    await usuario.keyboard('{Escape}')
    const expandir = screen.getByRole('button', { name: 'Tela cheia' })
    expect(expandir).toHaveFocus()
    expect(document.body.style.overflow).not.toBe('hidden')
    expect(externo).not.toHaveAttribute('inert')
    expect(screen.getByLabelText('Responsável')).toHaveValue('ordem:ana')
  })

  it('mantém o rascunho e fecha primeiro a reserva, preservando o modo expandido', async () => {
    const usuario = userEvent.setup()
    render(<PainelDisponibilidade {...propriedades} />)
    await usuario.type(screen.getByLabelText('Equipamento'), 'EQ-RASCUNHO')
    await usuario.click(screen.getByRole('button', { name: 'Tela cheia' }))
    await usuario.click(screen.getByRole('button', { name: 'Reservar horário' }))
    const reserva = screen.getByRole('dialog', { name: 'Reservar horário' })
    expect(screen.getByLabelText('Equipamento')).toHaveValue('EQ-RASCUNHO')
    fireEvent(reserva, new Event('cancel', { cancelable: true }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sair da tela cheia' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Sair da tela cheia' }))
    expect(screen.getByLabelText('Equipamento')).toHaveValue('EQ-RASCUNHO')
  })

  it('acompanha a saída nativa do navegador e mantém a agenda montada', async () => {
    const usuario = userEvent.setup()
    const { container } = render(<PainelDisponibilidade {...propriedades} />)
    const raiz = container.querySelector<HTMLElement>('#cronograma-equipe')
    if (!raiz) throw new Error('Agenda ausente')
    const solicitar = vi.fn(async () => {
      Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: raiz })
      document.dispatchEvent(new Event('fullscreenchange'))
    })
    Object.defineProperty(raiz, 'requestFullscreen', { configurable: true, value: solicitar })
    const sair = vi.fn(async () => {
      Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: null })
      document.dispatchEvent(new Event('fullscreenchange'))
    })
    Object.defineProperty(document, 'exitFullscreen', { configurable: true, value: sair })
    await usuario.selectOptions(screen.getByLabelText('Setor'), 'Mecânica')
    await usuario.click(screen.getByRole('button', { name: 'Tela cheia' }))
    expect(solicitar).toHaveBeenCalledOnce()
    await usuario.click(screen.getByRole('button', { name: 'Sair da tela cheia' }))
    expect(sair).toHaveBeenCalledOnce()
    await usuario.click(screen.getByRole('button', { name: 'Tela cheia' }))
    act(() => {
      Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: null })
      document.dispatchEvent(new Event('fullscreenchange'))
    })
    expect(screen.getByRole('button', { name: 'Tela cheia' })).toBeInTheDocument()
    expect(screen.getByLabelText('Setor')).toHaveValue('Mecânica')
  })

  it('continua expandido na janela quando o navegador recusa a API e restaura estilos ao desmontar', async () => {
    const usuario = userEvent.setup()
    const { container, unmount } = render(<PainelDisponibilidade {...propriedades} />)
    const raiz = container.querySelector<HTMLElement>('#cronograma-equipe')
    if (!raiz) throw new Error('Agenda ausente')
    Object.defineProperty(raiz, 'requestFullscreen', {
      configurable: true,
      value: vi.fn().mockRejectedValue(new Error('Recusado')),
    })
    const overflowAnterior = document.body.style.overflow
    await usuario.click(screen.getByRole('button', { name: 'Tela cheia' }))
    expect(screen.getByRole('button', { name: 'Sair da tela cheia' })).toBeInTheDocument()
    unmount()
    expect(document.body.style.overflow).toBe(overflowAnterior)
  })
})
