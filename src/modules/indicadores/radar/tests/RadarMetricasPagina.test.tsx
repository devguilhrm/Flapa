import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { RadarMetricasPagina } from '../presentation/pages/RadarMetricasPagina'

vi.mock('../../../../components/hooks/useAnimacaoGrafico', () => ({
  useAnimacaoGrafico: () => ({}),
}))

describe('Radar de métricas', () => {
  it('sincroniza o equipamento entre resumo, tendência e R(t)', async () => {
    const usuario = userEvent.setup()
    render(<RadarMetricasPagina />)
    expect(screen.getByRole('heading', { name: 'Radar de métricas', level: 1 })).toBeInTheDocument()
    expect(screen.getByText('100', { selector: '.radar-resumo strong' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: /Filtrar equipamento/ }))
    await usuario.selectOptions(
      screen.getByRole('combobox', { name: 'Equipamento' }),
      'Escavadeira 203',
    )
    expect(screen.getByText('36', { selector: '.radar-resumo strong' })).toBeInTheDocument()
    const pareto = screen.getByRole('region', { name: 'Diagrama de Pareto' })
    expect(
      within(pareto).getByText('36', { selector: '.manutencao-resumo strong' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Escavadeira 203' })).toBeInTheDocument()
    expect(
      screen.getByText(/Escavadeira 203 · Explore|Escavadeira 203/, {
        selector: '.rt-contexto span',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText(/36 falhas resolvidas/)).toBeInTheDocument()
  })

  it('permite investigar um grupo do Pareto por teclado e mantém a tabela alinhada', async () => {
    const usuario = userEvent.setup()
    render(<RadarMetricasPagina />)
    const grupo = screen.getByRole('group', { name: 'Consultar grupos por causa' })
    const barra = within(grupo).getAllByRole('button')[0]
    barra.focus()
    await usuario.keyboard('{Enter}')
    expect(barra).toHaveAttribute('aria-pressed', 'true')
    const nome = barra.getAttribute('aria-label')?.split(':')[0]
    expect(screen.getByRole('status')).toHaveTextContent(nome ?? '')
    await usuario.click(screen.getByText('Ver valores do gráfico'))
    const linha = screen.getByRole('row', { name: new RegExp(nome ?? '') })
    expect(linha).toHaveAttribute('data-selecionado', 'true')
  })
})
