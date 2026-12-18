import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { RadarMetricasPagina } from '../presentation/pages/RadarMetricasPagina'

vi.mock('../../../../components/hooks/useAnimacaoGrafico', () => ({
  useAnimacaoGrafico: () => ({}),
}))

describe('Radar de métricas', () => {
  it('organiza Pareto, indicadores e R(t) em cards separados com cabeçalhos internos', () => {
    render(<RadarMetricasPagina />)
    const pareto = screen.getByRole('heading', { name: 'Diagrama de Pareto' })
    const indicadores = screen.getByRole('heading', { name: 'MTBF, MTTR e disponibilidade' })
    const rt = screen.getByRole('region', { name: 'Confiabilidade R(t)' })
    expect(pareto.closest('.manutencao-pareto-card')).not.toBeNull()
    expect(indicadores.closest('.confiabilidade-painel')).not.toBeNull()
    expect(rt.parentElement).toBe(screen.getByRole('main'))
    expect(
      within(screen.getByRole('region', { name: 'MTBF, MTTR e disponibilidade' })).queryByRole(
        'heading',
        { name: 'Confiabilidade R(t)' },
      ),
    ).not.toBeInTheDocument()
  })
  it('remove textos repetidos e preserva a ajuda para interpretar os gráficos', async () => {
    const usuario = userEvent.setup()
    render(<RadarMetricasPagina />)
    expect(screen.queryByText('Indicadores de janeiro a junho de 2026.')).not.toBeInTheDocument()
    expect(
      screen.queryByText('Acompanhe a tendência mensal dos equipamentos da amostra.'),
    ).not.toBeInTheDocument()
    expect(screen.queryByText('Modelo baseado no histórico da amostra')).not.toBeInTheDocument()
    expect(screen.getByText(/Escalas próprias por indicador/)).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Sobre o Pareto' }))
    expect(
      screen.getByText('As datas da amostra são fictícias, de janeiro a junho de 2026.'),
    ).toBeVisible()
    await usuario.click(screen.getByRole('button', { name: 'Fórmulas e origem' }))
    expect(screen.getByText(/exclui paradas planejadas/)).toBeVisible()
    await usuario.click(screen.getByRole('button', { name: 'Como ler R(t)' }))
    expect(screen.getByText(/não uma previsão individual nem garantia de operação/)).toBeVisible()
  })
  it('pesquisa problemas por nome e aplica a opção encontrada ao Pareto', async () => {
    const usuario = userEvent.setup()
    render(<RadarMetricasPagina />)
    const painel = within(screen.getByRole('region', { name: 'Diagrama de Pareto' }))
    await usuario.click(painel.getByRole('combobox', { name: 'Problema' }))
    const pesquisa = painel.getByRole('searchbox', { name: 'Pesquisar problema' })
    await usuario.type(pesquisa, 'HIDRAULICO')
    expect(painel.queryByRole('option', { name: 'Pneus' })).not.toBeInTheDocument()
    expect(painel.getByRole('option', { name: 'Todos os problemas' })).toBeInTheDocument()
    await usuario.keyboard('{Enter}')
    expect(painel.getByRole('combobox', { name: 'Problema' })).toHaveTextContent(
      'Sistema hidráulico',
    )
    expect(painel.getByText('5', { selector: '.manutencao-resumo strong' })).toBeInTheDocument()
    expect(screen.getByText('100', { selector: '.radar-resumo strong' })).toBeInTheDocument()
    await usuario.click(painel.getByRole('combobox', { name: 'Problema' }))
    await usuario.type(painel.getByRole('searchbox'), 'inexistente')
    expect(painel.getByText('Nenhuma opção encontrada.')).toBeInTheDocument()
  })
  it('permite trocar o equipamento nos outros gráficos e sincroniza os filtros', async () => {
    const usuario = userEvent.setup()
    render(<RadarMetricasPagina />)
    const tendencia = screen.getByRole('combobox', { name: 'Equipamento da evolução mensal' })
    const curva = screen.getByRole('combobox', { name: 'Equipamento da confiabilidade R(t)' })
    await usuario.click(tendencia)
    await usuario.click(screen.getByRole('option', { name: 'Escavadeira 203' }))
    expect(curva).toHaveTextContent('Escavadeira 203')
    expect(screen.getByRole('combobox', { name: 'Equipamento' })).toHaveTextContent(
      'Escavadeira 203',
    )
    expect(screen.getByText('36', { selector: '.radar-resumo strong' })).toBeInTheDocument()
    await usuario.click(curva)
    await usuario.click(screen.getByRole('option', { name: 'Todos os equipamentos' }))
    expect(tendencia).toHaveTextContent('Todos os equipamentos')
    expect(screen.getByText('100', { selector: '.radar-resumo strong' })).toBeInTheDocument()
  })
  it('reúne os filtros no Pareto e remove os avisos marcados', () => {
    render(<RadarMetricasPagina />)
    const painel = within(screen.getByRole('region', { name: 'Diagrama de Pareto' }))
    expect(painel.getByRole('combobox', { name: 'Equipamento' })).toBeInTheDocument()
    expect(painel.getByRole('combobox', { name: 'Problema' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Sobre os indicadores' })).not.toBeInTheDocument()
    expect(
      screen.queryByText('Amostra demonstrativa · datas fictícias de jan–jun 2026'),
    ).not.toBeInTheDocument()
  })
  it('distingue clique de teclado para remover o realce de toque sem perder o foco acessível', async () => {
    const usuario = userEvent.setup()
    render(<RadarMetricasPagina />)
    const pagina = screen.getByRole('main')
    const periodo = within(screen.getByRole('group', { name: 'Calendário do Pareto' }))
    const proximo = periodo.getByRole('button', { name: 'Próximo período do Pareto' })
    await usuario.click(proximo)
    expect(pagina).toHaveAttribute('data-input-mode', 'pointer')
    await usuario.keyboard('{Tab}')
    expect(pagina).toHaveAttribute('data-input-mode', 'keyboard')
    expect(screen.getByRole('button', { name: 'Causa' })).toHaveFocus()
    await usuario.keyboard('{Tab}')
    expect(screen.getByRole('button', { name: 'Equipamento' })).toHaveFocus()
    await usuario.keyboard('{Tab}')
    expect(screen.getByRole('combobox', { name: 'Problema' })).toHaveFocus()
    await usuario.keyboard('{Tab}')
    expect(screen.getByRole('combobox', { name: 'Equipamento' })).toHaveFocus()
  })
  it('recolhe detalhes e permite fechar por teclado', async () => {
    const usuario = userEvent.setup()
    render(<RadarMetricasPagina />)
    for (const nome of ['Fórmulas e origem', 'Como ler R(t)', 'Sobre o Pareto']) {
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
  it('filtra por mês e navega entre anos mantendo o rótulo sincronizado', async () => {
    const user = userEvent.setup()
    render(<RadarMetricasPagina />)
    const panel = within(screen.getByRole('region', { name: 'Diagrama de Pareto' }))
    expect(panel.getByText('Janeiro de 2026')).toBeInTheDocument()
    expect(panel.getByText('21', { selector: '.manutencao-resumo strong' })).toBeInTheDocument()
    expect(panel.queryByRole('button', { name: 'Hoje' })).not.toBeInTheDocument()
    expect(panel.queryByRole('button', { name: 'Ano' })).not.toBeInTheDocument()
    await user.click(panel.getByRole('button', { name: 'Período anterior do Pareto' }))
    expect(panel.getByText('Dezembro de 2025')).toBeInTheDocument()
    expect(panel.getByText('0', { selector: '.manutencao-resumo strong' })).toBeInTheDocument()
    await user.click(panel.getByRole('button', { name: 'Próximo período do Pareto' }))
    expect(panel.getByText('Janeiro de 2026')).toBeInTheDocument()
    await user.click(panel.getByRole('combobox', { name: 'Problema' }))
    await user.click(panel.getByRole('option', { name: 'Sistema hidráulico' }))
    expect(panel.getByText('5', { selector: '.manutencao-resumo strong' })).toBeInTheDocument()
    await user.click(panel.getByRole('button', { name: 'Próximo período do Pareto' }))
    expect(panel.getByText('Fevereiro de 2026')).toBeInTheDocument()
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
      within(pareto).getByText('5', { selector: '.manutencao-resumo strong' }),
    ).toBeInTheDocument()
    await usuario.click(screen.getByRole('combobox', { name: 'Equipamento' }))
    await usuario.click(screen.getByRole('option', { name: 'Escavadeira 203' }))
    expect(
      within(pareto).getByText('3', { selector: '.manutencao-resumo strong' }),
    ).toBeInTheDocument()
    expect(screen.getByText('36', { selector: '.radar-resumo strong' })).toBeInTheDocument()
    const valores = within(pareto).getByRole('button', { name: 'Ver valores do gráfico' })
    expect(valores).toHaveAttribute('aria-expanded', 'false')
    await usuario.click(valores)
    expect(valores).toHaveAttribute('aria-expanded', 'true')
    expect(
      within(pareto).getByRole('row', { name: 'Sistema hidráulico 3 100%' }),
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
      within(pareto).getByText('7', { selector: '.manutencao-resumo strong' }),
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
          within(pareto).getByText('5', { selector: '.manutencao-resumo strong' }),
        ).toBeInTheDocument()
      } finally {
        window.matchMedia = mediaOriginal
        if (vibracaoOriginal) Object.defineProperty(navigator, 'vibrate', vibracaoOriginal)
        else Reflect.deleteProperty(navigator, 'vibrate')
      }
    },
  )

  it('filtra pelo select no Pareto e restaura todos os equipamentos', async () => {
    const usuario = userEvent.setup()
    render(<RadarMetricasPagina />)
    const pareto = screen.getByRole('region', { name: 'Diagrama de Pareto' })
    expect(screen.getAllByRole('combobox', { name: /Equipamento/i })).toHaveLength(3)
    const filtro = screen.getByRole('combobox', { name: 'Equipamento' })
    expect(filtro).toHaveAttribute('aria-expanded', 'false')
    await usuario.click(filtro)
    expect(filtro).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('option', { name: 'Todos os equipamentos' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('option', { name: 'Escavadeira 203' }))
    expect(
      within(pareto).getByText('7', { selector: '.manutencao-resumo strong' }),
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
      within(pareto).getByText('21', { selector: '.manutencao-resumo strong' }),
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
      within(pareto).getByText('7', { selector: '.manutencao-resumo strong' }),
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
    await usuario.click(painel.getByRole('button', { name: 'Período anterior do Pareto' }))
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
