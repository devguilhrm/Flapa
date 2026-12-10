import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { useState } from 'react'
import { MenuAplicacao } from '../../../app/layout/AppMenu'
import { AbasDeslizantes } from '../AbasDeslizantes'

function AbasTeste() {
  const [valor, definir] = useState('primeiro')
  return (
    <AbasDeslizantes
      valor={valor}
      aoAlterar={definir}
      rotulo="Grupos"
      opcoes={[
        { valor: 'primeiro', rotulo: 'Segurança' },
        { valor: 'segundo', rotulo: 'Hidráulico' },
        { valor: 'terceiro', rotulo: 'Elétrico' },
      ]}
    />
  )
}
describe('Navegação operacional', () => {
  it('move seleção e foco entre abas com setas, Home e End', async () => {
    const usuario = userEvent.setup()
    render(<AbasTeste />)
    const abas = within(screen.getByRole('tablist', { name: 'Grupos' }))
    abas.getByRole('tab', { name: 'Segurança' }).focus()
    await usuario.keyboard('{ArrowRight}')
    expect(abas.getByRole('tab', { name: 'Hidráulico' })).toHaveAttribute('aria-selected', 'true')
    expect(abas.getByRole('tab', { name: 'Hidráulico' })).toHaveFocus()
    await usuario.keyboard('{End}')
    expect(abas.getByRole('tab', { name: 'Elétrico' })).toHaveFocus()
    await usuario.keyboard('{Home}')
    expect(abas.getByRole('tab', { name: 'Segurança' })).toHaveFocus()
  })
  it('recolhe ramos, remove links do foco e sincroniza a rota ativa', async () => {
    const usuario = userEvent.setup()
    render(
      <MemoryRouter
        initialEntries={['/inspecoes']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <MenuAplicacao perfil="administrador" />
      </MemoryRouter>,
    )
    const gestao = screen.getByRole('button', { name: 'Gestão' })
    const ramoGestao = gestao.closest('.branched-menu__section')
    expect(screen.getByRole('button', { name: 'Configuração' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Operação' })).not.toBeInTheDocument()
    expect(ramoGestao).toHaveAttribute('data-open')
    expect(gestao).toHaveAttribute('aria-expanded', 'true')
    await usuario.click(gestao)
    expect(ramoGestao).not.toHaveAttribute('data-open')
    expect(gestao).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('link', { name: 'Ordens de serviço', hidden: true })).toHaveAttribute(
      'tabindex',
      '-1',
    )
    await usuario.click(gestao)
    expect(ramoGestao).toHaveAttribute('data-open')
    await usuario.click(screen.getByRole('link', { name: 'Radar de métricas' }))
    expect(screen.getByRole('link', { name: 'Radar de métricas' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await usuario.click(screen.getByRole('button', { name: 'Recolher menu' }))
    expect(screen.getByRole('button', { name: 'Expandir menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })
})
