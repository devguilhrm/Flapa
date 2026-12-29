import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { AbasDeslizantes } from './AbasDeslizantes'

function Exemplo() {
  const [valor, alterar] = useState('a')
  return (
    <AbasDeslizantes
      deslizar
      rotulo="Seções"
      valor={valor}
      aoAlterar={alterar}
      opcoes={[
        { valor: 'a', rotulo: 'Primeira' },
        { valor: 'b', rotulo: 'Segunda' },
      ]}
    />
  )
}

function ponteiro(alvo: HTMLElement, tipo: string, x: number, y: number) {
  const evento = new MouseEvent(tipo, { bubbles: true, clientX: x, clientY: y, button: 0 })
  Object.defineProperties(evento, { pointerId: { value: 1 }, isPrimary: { value: true } })
  fireEvent(alvo, evento)
}

describe('Gestos nas abas', () => {
  it('mostra a dica e acompanha o arraste, retornando ao repouso ao cancelar', () => {
    render(<Exemplo />)
    const barra = screen.getByRole('tablist')
    expect(screen.getByText('Clique ou deslize para trocar de aba')).toBeInTheDocument()
    ponteiro(barra, 'pointerdown', 200, 100)
    ponteiro(barra, 'pointermove', 170, 100)
    expect(barra).toHaveAttribute('data-arrastando', 'true')
    expect(barra.style.getPropertyValue('--tabs-arraste')).not.toBe('0px')
    expect(screen.queryByText('Clique ou deslize para trocar de aba')).not.toBeInTheDocument()
    ponteiro(barra, 'pointercancel', 170, 100)
    expect(barra).not.toHaveAttribute('data-arrastando')
    expect(barra.style.getPropertyValue('--tabs-arraste')).toBe('0px')
    expect(screen.getByRole('tab', { name: 'Primeira' })).toHaveAttribute('aria-selected', 'true')
  })
  it('preserva rolagem que começa vertical mesmo terminando na horizontal', () => {
    render(<Exemplo />)
    const barra = screen.getByRole('tablist')
    ponteiro(barra, 'pointerdown', 200, 100)
    ponteiro(barra, 'pointermove', 195, 140)
    ponteiro(barra, 'pointerup', 60, 145)
    expect(screen.getByRole('tab', { name: 'Primeira' })).toHaveAttribute('aria-selected', 'true')
  })

  it('transfere o foco com o gesto e bloqueia o clique gerado ao soltar', async () => {
    const usuario = userEvent.setup()
    render(<Exemplo />)
    const primeira = screen.getByRole('tab', { name: 'Primeira' })
    primeira.focus()
    ponteiro(primeira, 'pointerdown', 200, 100)
    ponteiro(primeira, 'pointerup', 80, 100)
    fireEvent.click(primeira, { detail: 1 })
    const segunda = screen.getByRole('tab', { name: 'Segunda' })
    expect(segunda).toHaveAttribute('aria-selected', 'true')
    expect(segunda).toHaveFocus()
    await usuario.click(primeira)
    expect(primeira).toHaveAttribute('aria-selected', 'true')
    await usuario.keyboard('{ArrowRight}')
    expect(segunda).toHaveFocus()
  })

  it('ignora gestos cancelados e movimentos curtos', () => {
    render(<Exemplo />)
    const barra = screen.getByRole('tablist')
    ponteiro(barra, 'pointerdown', 200, 100)
    ponteiro(barra, 'pointercancel', 80, 100)
    ponteiro(barra, 'pointerup', 80, 100)
    ponteiro(barra, 'pointerdown', 200, 100)
    ponteiro(barra, 'pointerup', 180, 100)
    expect(screen.getByRole('tab', { name: 'Primeira' })).toHaveAttribute('aria-selected', 'true')
  })
})
