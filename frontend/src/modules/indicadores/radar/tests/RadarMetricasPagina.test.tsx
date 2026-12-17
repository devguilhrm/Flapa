import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { RadarMetricasPagina } from '../presentation/pages/RadarMetricasPagina'

vi.mock('../../../../components/hooks/useAnimacaoGrafico', () => ({
  useAnimacaoGrafico: () => ({}),
}))

describe('Radar de métricas', () => {
  it('distingue clique de teclado para remover o realce de toque sem perder o foco acessível', async () => {
    const usuario = userEvent.setup()
    render(<RadarMetricasPagina />)
    const pagina = screen.getByRole('main')
    const periodo = within(screen.getByRole('group', { name: 'Período do Pareto' }))
    await usuario.click(periodo.getByRole('button', { name: 'Ano' }))
    expect(pagina).toHaveAttribute('data-input-mode', 'pointer')
    await usuario.keyboard('{ArrowLeft}')
    expect(pagina).toHaveAttribute('data-input-mode', 'keyboard')
    expect(periodo.getByRole('button', { name: 'Semana' })).toHaveFocus()
  })
  it('recolhe detalhes e permite fechar por teclado', async () => {
    const usuario = userEvent.setup()
    render(<RadarMetricasPagina />)
    for (const nome of [
      'Sobre os indicadores',
      'Fórmulas e origem',
      'Como ler R(t)',
      'Sobre o Pareto',
    ]) {
      const botao = screen.getByRole('button', { name: nome })
      expect(botao).toHaveAttribute('aria-expanded', 'false')
      const painel = document.getElementById(botao.getAttribute('aria-controls') ?? '')
      expect(painel).toHaveAttribute('inert')
      await usuario.click(botao)
      expect(botao).toHaveAttribute('aria-expanded', 'true')
      expect(painel).not.toHaveAttribute('inert')
      await usuario.keyboard('{Escape}')
      expect(botao).toHaveAttribute('aria-expanded', 'false')
      expect(botao).toHaveFocus()
    }
    expect(screen.getByText('100', { selector: '.radar-resumo strong' })).toBeInTheDocument()
  })
  it('filtra o Pareto pelo ano do calendário', async () => {
    const user = userEvent.setup()
    render(<RadarMetricasPagina />)
    const panel = within(screen.getByRole('region', { name: 'Diagrama de Pareto' }))
    await user.click(panel.getByRole('button', { name: 'Próximo período do Pareto' }))
    expect(panel.getByText('0', { selector: '.manutencao-resumo strong' })).toBeInTheDocument()
    await user.click(panel.getByRole('button', { name: 'Período anterior do Pareto' }))
    expect(panel.getByText('100', { selector: '.manutencao-resumo strong' })).toBeInTheDocument()
    await user.click(panel.getByRole('button', { name: 'Mês' }))
    expect(panel.getByText('21', { selector: '.manutencao-resumo strong' })).toBeInTheDocument()
    await user.click(panel.getByRole('button', { name: 'Semana' }))
    expect(panel.getByText('0', { selector: '.manutencao-resumo strong' })).toBeInTheDocument()
    await user.click(panel.getByRole('button', { name: 'Próximo período do Pareto' }))
    expect(panel.getByText('15', { selector: '.manutencao-resumo strong' })).toBeInTheDocument()
    await user.click(panel.getByRole('combobox', { name: 'Problema' }))
    await user.click(panel.getByRole('option', { name: 'Sistema hidráulico' }))
    expect(panel.getByText('5', { selector: '.manutencao-resumo strong' })).toBeInTheDocument()
  })
  it('combina problema e equipamento, recalcula a tabela e permite limpar o problema', async () => {
    const usuario = userEvent.setup()
    render(<RadarMetricasPagina />)
    const pareto = screen.getByRole('region', { name: 'Diagrama de Pareto' })
    const problema = within(pareto).getByRole('combobox', { name: 'Problema' })
    await usuario.click(problema)
    await usuario.click(within(pareto).getByRole('option', { name: 'Sistema hidráulico' }))
    expect(
      within(pareto).getByText('30', { selector: '.manutencao-resumo strong' }),
    ).toBeInTheDocument()
    await usuario.click(screen.getByRole('combobox', { name: 'Equipamento' }))
    await usuario.click(screen.getByRole('option', { name: 'Escavadeira 203' }))
    expect(
      within(pareto).getByText('18', { selector: '.manutencao-resumo strong' }),
    ).toBeInTheDocument()
    expect(screen.getByText('36', { selector: '.radar-resumo strong' })).toBeInTheDocument()
    const valores = within(pareto).getByRole('button', { name: 'Ver valores do gráfico' })
    expect(valores).toHaveAttribute('aria-expanded', 'false')
    await usuario.click(valores)
    expect(valores).toHaveAttribute('aria-expanded', 'true')
    expect(
      within(pareto).getByRole('row', { name: 'Sistema hidráulico 18 100%' }),
    ).toBeInTheDocument()
    await usuario.click(problema)
    await usuario.click(within(pareto).getByRole('option', { name: 'Pneus' }))
    expect(
      within(pareto).getByText('Nenhuma falha encontrada para este equipamento e problema.'),
    ).toBeInTheDocument()
    expect(within(pareto).queryByText(/ao menos 80%/)).not.toBeInTheDocument()
    await usuario.click(problema)
    await usuario.click(within(pareto).getByRole('option', { name: 'Todos os problemas' }))
    expect(
      within(pareto).getByText('36', { selector: '.manutencao-resumo strong' }),
    ).toBeInTheDocument()
    await usuario.click(valores)
    expect(valores).toHaveAttribute('aria-expanded', 'false')
  })

  it.each([false, true])(
    'respeita movimento reduzido=%s no feedback tátil mobile',
    async (reduzido) => {
      const usuario = userEvent.setup()
      const vibrar = vi.fn()
      const mediaOriginal = window.matchMedia
      const vibracaoOriginal = Object.getOwnPropertyDescriptor(navigator, 'vibrate')
      window.matchMedia = vi.fn(
        (consulta: string) =>
          ({
            matches: consulta === '(pointer: coarse)' || reduzido,
          }) as MediaQueryList,
      )
      Object.defineProperty(navigator, 'vibrate', { configurable: true, value: vibrar })
      try {
        render(<RadarMetricasPagina />)
        const pareto = screen.getByRole('region', { name: 'Diagrama de Pareto' })
        await usuario.click(within(pareto).getByRole('combobox', { name: 'Problema' }))
        await usuario.click(within(pareto).getByRole('option', { name: 'Sistema hidráulico' }))
        expect(vibrar).toHaveBeenCalledTimes(reduzido ? 0 : 1)
        expect(
          within(pareto).getByText('30', { selector: '.manutencao-resumo strong' }),
        ).toBeInTheDocument()
      } finally {
        window.matchMedia = mediaOriginal
        if (vibracaoOriginal) Object.defineProperty(navigator, 'vibrate', vibracaoOriginal)
        else Reflect.deleteProperty(navigator, 'vibrate')
      }
    },
  )

  it('filtra pelo único select superior e restaura todos os equipamentos', async () => {
    const usuario = userEvent.setup()
    render(<RadarMetricasPagina />)
    const pareto = screen.getByRole('region', { name: 'Diagrama de Pareto' })
    expect(screen.getAllByRole('combobox', { name: /Equipamento/i })).toHaveLength(1)
    const filtro = screen.getByRole('combobox', { name: 'Equipamento' })
    expect(filtro).toHaveAttribute('aria-expanded', 'false')
    await usuario.click(filtro)
    expect(filtro).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('option', { name: 'Todos os equipamentos' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('option', { name: 'Escavadeira 203' }))
    expect(
      within(pareto).getByText('36', { selector: '.manutencao-resumo strong' }),
    ).toBeInTheDocument()
    expect(screen.getByText('36', { selector: '.radar-resumo strong' })).toBeInTheDocument()
    await usuario.click(within(pareto).getByRole('button', { name: 'Equipamento' }))
    expect(
      within(pareto)
        .getByRole('group', { name: 'Consultar grupos por equipamento' })
        .querySelectorAll('button'),
    ).toHaveLength(1)
    await usuario.click(filtro)
    await usuario.click(screen.getByRole('option', { name: 'Todos os equipamentos' }))
    expect(
      within(pareto).getByText('100', { selector: '.manutencao-resumo strong' }),
    ).toBeInTheDocument()
    expect(screen.getByText('100', { selector: '.radar-resumo strong' })).toBeInTheDocument()
  })

  it('sincroniza o equipamento entre resumo, tendência e R(t)', async () => {
    const usuario = userEvent.setup()
    render(<RadarMetricasPagina />)
    expect(screen.queryByRole('heading', { name: 'Radar de métricas' })).not.toBeInTheDocument()
    expect(screen.queryByText('GESTÃO / INDICADORES')).not.toBeInTheDocument()
    expect(
      screen.queryByText('Veja onde as falhas se concentram e como afetam a operação.'),
    ).not.toBeInTheDocument()
    expect(screen.queryByText('Amostra demonstrativa · jan–jun 2026')).not.toBeInTheDocument()
    expect(screen.getByText('100', { selector: '.radar-resumo strong' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('combobox', { name: 'Equipamento' }))
    await usuario.click(screen.getByRole('option', { name: 'Escavadeira 203' }))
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

  it('navega pelos grupos do Pareto e sincroniza barra, tooltip e seleção', async () => {
    const usuario = userEvent.setup()
    render(<RadarMetricasPagina />)
    const painel = within(screen.getByRole('region', { name: 'Diagrama de Pareto' }))
    const anterior = painel.getByRole('button', { name: 'Grupo anterior do Pareto' })
    const proximo = painel.getByRole('button', { name: 'Próximo grupo do Pareto' })
    const barras = within(
      painel.getByRole('group', { name: 'Consultar grupos por causa' }),
    ).getAllByRole('button')
    expect(anterior).toBeDisabled()
    await usuario.click(proximo)
    const nome = barras[1].getAttribute('aria-label')!.split(':')[0]
    expect(painel.getByRole('status')).toHaveTextContent(nome)
    expect(painel.getByRole('tooltip')).toHaveTextContent(nome)
    expect(barras[1]).toHaveAttribute('aria-pressed', 'true')
    const posicao = document.querySelector('.pareto-inspecao circle')?.getAttribute('cx')
    await usuario.click(anterior)
    expect(barras[0]).toHaveAttribute('aria-pressed', 'true')
    expect(document.querySelector('.pareto-inspecao circle')?.getAttribute('cx')).not.toBe(posicao)
    for (let i = 1; i < barras.length; i++) await usuario.click(proximo)
    expect(proximo).toBeDisabled()
    await usuario.click(barras[1])
    expect(painel.getByRole('tooltip')).toHaveTextContent(nome)
    await usuario.click(painel.getByRole('button', { name: 'Próximo período do Pareto' }))
    expect(
      painel.queryByRole('button', { name: 'Próximo grupo do Pareto' }),
    ).not.toBeInTheDocument()
    expect(painel.queryByRole('tooltip')).not.toBeInTheDocument()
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
    expect(
      within(screen.getByRole('region', { name: 'Diagrama de Pareto' })).getByRole('status'),
    ).toHaveTextContent(nome ?? '')
    await usuario.click(screen.getByText('Ver valores do gráfico'))
    const linha = screen.getByRole('row', { name: new RegExp(nome ?? '') })
    expect(linha).toHaveAttribute('data-selecionado', 'true')
  })
})
