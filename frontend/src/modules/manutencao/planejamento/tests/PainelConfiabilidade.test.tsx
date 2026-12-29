import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PainelConfiabilidade } from '../presentation/components/PainelConfiabilidade'

vi.mock('../../../../components/hooks/useAnimacaoGrafico', () => ({
  useAnimacaoGrafico: () => ({}),
}))

describe('painel de confiabilidade', () => {
  it('mostra o último mês e navega pela amostra sem ultrapassar os limites', async () => {
    const usuario = userEvent.setup()
    render(<PainelConfiabilidade />)
    const barra = screen.getByRole('status')
    const anterior = screen.getByRole('button', { name: 'Mês anterior' })
    const seguinte = screen.getByRole('button', { name: 'Próximo mês' })
    expect(barra).toHaveTextContent('jun/26')
    expect(barra).toHaveTextContent('13 falhas resolvidas')
    expect(seguinte).toBeDisabled()
    await usuario.click(anterior)
    expect(barra).toHaveTextContent('mai/26')
    expect(screen.getByRole('tooltip')).toHaveTextContent('Disponibilidade · mai/26')
    const marcador = document.querySelector('.confiabilidade-inspecao circle')
    const posicaoMaio = marcador?.getAttribute('cx')
    await usuario.click(seguinte)
    expect(barra).toHaveTextContent('jun/26')
    expect(screen.getByRole('tooltip')).toHaveTextContent('Disponibilidade · jun/26')
    expect(document.querySelector('.confiabilidade-inspecao circle')?.getAttribute('cx')).not.toBe(
      posicaoMaio,
    )
    for (let i = 0; i < 5; i++) await usuario.click(anterior)
    expect(barra).toHaveTextContent('jan/26')
    expect(anterior).toBeDisabled()
    await usuario.selectOptions(
      screen.getByRole('combobox', { name: 'Equipamento' }),
      'Escavadeira 203',
    )
    expect(barra).toHaveTextContent('jan/26')
    expect(barra).toHaveTextContent('h de operação')
  })

  it('sincroniza recorte, indicador, gráfico e tabela', async () => {
    const usuario = userEvent.setup()
    const tela = render(<PainelConfiabilidade />)

    expect(screen.getByText(/100 falhas resolvidas/)).toBeInTheDocument()
    await usuario.selectOptions(
      screen.getByRole('combobox', { name: 'Equipamento' }),
      'Escavadeira 203',
    )
    expect(screen.getByText(/36 falhas resolvidas/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Confiabilidade R(t)' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Confiabilidade de 100%/ })).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: /Filtrar análise/ }))
    expect(screen.getByRole('group', { name: 'Filtros da confiabilidade' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: '72 h' }))
    expect(screen.getByText('Até 72 h · R(t)')).toBeInTheDocument()
    await usuario.clear(screen.getByRole('spinbutton', { name: 'Horizonte de operação (horas)' }))
    await usuario.type(
      screen.getByRole('spinbutton', { name: 'Horizonte de operação (horas)' }),
      '100',
    )
    expect(screen.getByText('Até 100 h · R(t)')).toBeInTheDocument()
    expect(screen.getByText('Chance de falhar até esse ponto')).toBeInTheDocument()
    const regua = screen.getByRole('slider', { name: 'Inspecionar hora do horizonte' })
    fireEvent.change(regua, { target: { value: '500' } })
    expect(regua).toHaveAttribute('aria-valuetext', '50 horas')
    expect(screen.getByText('Até 50 h · R(t)')).toBeInTheDocument()
    await usuario.click(screen.getByText('Consultar valores do horizonte'))
    expect(
      screen.getByRole('columnheader', { name: 'Risco condicional / 1 h' }),
    ).toBeInTheDocument()
    const tabelaRt = screen
      .getByRole('columnheader', { name: 'Risco condicional / 1 h' })
      .closest('table')
    if (!tabelaRt) throw new Error('Tabela R(t) ausente')
    expect(within(tabelaRt).getAllByRole('row')).toHaveLength(6)
    await usuario.click(screen.getByRole('button', { name: /Filtrar análise/ }))
    await usuario.clear(screen.getByRole('spinbutton', { name: 'Horizonte de operação (horas)' }))
    expect(
      screen.getByRole('spinbutton', { name: 'Horizonte de operação (horas)' }),
    ).toHaveAttribute('aria-invalid', 'true')
    expect(
      screen.getByText('Informe um horizonte inteiro entre 1 e 10.000 horas.'),
    ).toBeInTheDocument()

    const legenda = within(screen.getByRole('group', { name: 'Séries do gráfico' }))
    const mtbf = legenda.getByRole('button', { name: /Série MTBF/ })
    expect(mtbf).toHaveAttribute('aria-describedby', 'confiabilidade-tooltip')
    await usuario.click(mtbf)
    expect(mtbf).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText(/falhas resolvidas · .* h de operação/)).toBeInTheDocument()
    expect(tela.container.querySelectorAll('.confiabilidade-traco')).toHaveLength(3)
    expect(screen.getByText(/Escalas próprias por indicador/)).toBeInTheDocument()

    const mttr = tela.container.querySelector(
      '.confiabilidade-serie[data-metrica="mttr"] .confiabilidade-alvo-linha',
    )
    expect(mttr).not.toBeNull()
    const grafico = tela.container.querySelector('.confiabilidade-grafico svg')
    if (!grafico || !mttr) throw new Error('Gráfico incompleto')
    vi.spyOn(grafico, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 920 } as DOMRect)
    fireEvent.mouseMove(mttr, { clientX: 68 })
    expect(screen.getByRole('tooltip')).toHaveTextContent('MTTR · jan/26')
    expect(screen.getByRole('tooltip')).toHaveTextContent(/Tempo médio gasto no reparo/)
    fireEvent.mouseLeave(mttr)
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()

    const toque = new Event('pointerdown', { bubbles: true })
    Object.defineProperties(toque, { pointerType: { value: 'touch' }, clientX: { value: 68 } })
    fireEvent(mttr, toque)
    expect(screen.getByRole('tooltip')).toHaveTextContent('MTTR · jan/26')

    fireEvent.blur(mtbf)
    fireEvent.focus(mtbf)
    expect(screen.getByRole('tooltip')).toHaveTextContent(/Tempo médio de operação entre falhas/)

    await usuario.click(screen.getByText('Consultar valores por mês'))
    expect(screen.getByRole('columnheader', { name: 'Operação' })).toBeInTheDocument()
    const tabelaMensal = screen.getByRole('columnheader', { name: 'Operação' }).closest('table')
    if (!tabelaMensal) throw new Error('Tabela mensal ausente')
    expect(within(tabelaMensal).getAllByRole('row')).toHaveLength(7)
    expect(
      within(tabelaMensal)
        .getAllByRole('row')
        .some((linha) => linha.getAttribute('data-selecionado') === 'true'),
    ).toBe(true)
  })
})
