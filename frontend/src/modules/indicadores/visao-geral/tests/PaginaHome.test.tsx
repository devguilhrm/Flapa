import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { diaAgenda } from '../../../inspecoes/agenda/domain/dados'
import { PaginaHome } from '../presentation/pages/PaginaHome'

beforeEach(() => {
  vi.stubEnv('VITE_DATA_MODE', 'demo')
  localStorage.clear()
  sessionStorage.clear()
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  )
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

function renderizar() {
  return render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <PaginaHome />
    </MemoryRouter>,
  )
}

describe('Home operacional', () => {
  it('agenda pela ocorrência prioritária sem sair da visão geral', async () => {
    const usuario = userEvent.setup()
    renderizar()
    const acao = screen.getAllByRole('button', { name: /Agendar inspeção para/ })[0]
    await usuario.click(acao)
    const formulario = screen.getByRole('form', { name: 'Nova inspeção agendada' })
    expect(acao).toHaveAttribute('aria-expanded', 'true')
    expect(within(formulario).getByLabelText('Equipamento')).not.toHaveValue('')
    await usuario.type(within(formulario).getByLabelText('Inspetor'), 'Técnico de teste')
    const futura = new Date()
    futura.setDate(futura.getDate() + 2)
    await usuario.clear(within(formulario).getByLabelText('Data'))
    await usuario.type(within(formulario).getByLabelText('Data'), diaAgenda(futura))
    await usuario.type(within(formulario).getByLabelText('Horário'), '14:00')
    await usuario.click(within(formulario).getByRole('button', { name: 'Salvar agendamento' }))
    expect(await screen.findByText(/agendada neste dispositivo/)).toBeInTheDocument()
    expect(acao).toHaveAttribute('aria-expanded', 'false')
  })
  it('abre a análise profunda lateral com período próprio e detalhes ao foco', async () => {
    const usuario = userEvent.setup()
    renderizar()
    expect(screen.queryByRole('heading', { name: 'Resumo do período' })).not.toBeInTheDocument()
    const grafico = screen.getByRole('region', { name: 'Conclusões por dia' })
    await usuario.click(within(grafico).getByRole('tab', { name: 'Não conformidades' }))
    const gatilho = within(grafico).getByRole('button', { name: /Análise profunda/ })
    await usuario.click(gatilho)
    expect(gatilho).toHaveAttribute('aria-expanded', 'true')
    expect(gatilho.closest('.conclusoes-profunda-acao')).toBeInTheDocument()
    const profunda = within(grafico).getByLabelText('Análise profunda de não conformidades')
    expect(profunda).toHaveAttribute('data-open', 'true')
    expect(
      within(profunda).getByRole('combobox', { name: 'Tipo de equipamento' }),
    ).toBeInTheDocument()
    expect(
      within(grafico)
        .getByRole('region', { name: 'Correção das não conformidades' })
        .closest('.conclusoes-grafico-conteudo'),
    ).toBeInTheDocument()
    expect(
      within(profunda).getByRole('button', { name: 'Ocultar gráfico de correção' }),
    ).toBeInTheDocument()
    await usuario.click(within(profunda).getByRole('button', { name: 'Trimestre' }))
    expect(within(profunda).getByRole('button', { name: 'Trimestre' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await usuario.click(within(profunda).getByRole('button', { name: 'Personalizado' }))
    const aplicar = within(profunda).getByRole('button', { name: 'Aplicar' })
    await usuario.clear(within(profunda).getByLabelText('Início'))
    expect(aplicar).toBeDisabled()
    await usuario.click(gatilho)
    expect(profunda).toHaveAttribute('data-open', 'false')
  })
  it('apresenta os gráficos sem os quatro cards adicionais de resumo', () => {
    renderizar()
    expect(screen.queryByRole('group', { name: 'Indicadores do resumo' })).not.toBeInTheDocument()
    expect(screen.queryByText('Conclusões com data registrada')).not.toBeInTheDocument()
    expect(screen.queryByText('Conformidade dos itens')).not.toBeInTheDocument()
    expect(screen.queryByText('Inspeções com não conformidade')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Situação das inspeções' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Conclusões por dia' })).toBeInTheDocument()
  })

  it('alterna as três leituras do gráfico de conclusões e mantém seleção por clique', async () => {
    const usuario = userEvent.setup()
    renderizar()
    const grafico = screen.getByRole('region', { name: 'Conclusões por dia' })
    const abas = within(grafico).getByRole('tablist', { name: 'Visualização das conclusões' })
    expect(within(abas).getByRole('tab', { name: 'Conclusões' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await usuario.click(within(abas).getByRole('tab', { name: 'Análise geral' }))
    expect(within(grafico).getByText('Agendadas não executadas')).toBeInTheDocument()
    expect(within(grafico).getAllByText('Taxa de análise de NC').length).toBeGreaterThan(0)
    const colunas = within(grafico).getByRole('group', { name: 'Análise geral por dia' })
    const primeira = within(colunas).getAllByRole('button')[0]
    await usuario.click(primeira)
    expect(primeira).toHaveAttribute('aria-pressed', 'true')
    await usuario.click(primeira)
    expect(primeira).toHaveAttribute('aria-pressed', 'false')
    await usuario.click(within(abas).getByRole('tab', { name: 'Não conformidades' }))
    expect(within(grafico).getAllByText('NC identificadas').length).toBeGreaterThan(0)
    expect(within(grafico).getAllByText('NC analisadas').length).toBeGreaterThan(0)
  })

  it('isola o período de conclusões, mostra executores e valida o calendário', async () => {
    const usuario = userEvent.setup()
    renderizar()
    const grafico = screen.getByRole('region', { name: 'Conclusões por dia' })
    expect(grafico.querySelector('.conclusoes-cabecalho p')).toBeNull()
    const filtro = within(grafico).getByRole('group', { name: 'Período das conclusões' })
    const indicadores = screen.getByRole('region', { name: 'Indicadores operacionais da frente' })
    const resumoIndicadores = indicadores.textContent
    await usuario.click(within(filtro).getByRole('button', { name: '30 dias' }))
    expect(indicadores.textContent).toBe(resumoIndicadores)
    expect(screen.getByRole('region', { name: 'Conclusões por dia' })).toBeInTheDocument()
    expect(sessionStorage.getItem('flapa-periodo-conclusoes-sessao')).toContain('30')
    await usuario.click(within(filtro).getByRole('button', { name: '7 dias' }))
    const colunas = within(screen.getByRole('region', { name: 'Conclusões por dia' })).getByRole(
      'group',
      { name: 'Inspeções concluídas por dia' },
    )
    await usuario.click(within(colunas).getAllByRole('button')[0])
    expect(screen.getByText('Mais execuções')).toBeInTheDocument()
    expect(screen.getByText(/inspeções concluídas/)).toBeInTheDocument()
    await usuario.click(within(filtro).getByRole('button', { name: 'Personalizado' }))
    const calendario = screen.getByRole('group', { name: 'Calendário do período de conclusões' })
    await usuario.clear(within(calendario).getByLabelText('Início'))
    expect(within(calendario).getByRole('button', { name: 'Aplicar' })).toBeDisabled()
    await usuario.click(within(calendario).getByRole('button', { name: 'Limpar' }))
    expect(within(filtro).getByRole('button', { name: '7 dias' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('oferece visão administrativa sem rascunhos ou ação de execução', () => {
    renderizar()
    expect(screen.getByRole('heading', { name: 'Visão geral' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver inspeções' })).toHaveAttribute(
      'href',
      '/inspecoes?aba=inspecoes#painel-registros',
    )
    expect(screen.queryByText('Rascunho')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Continuar checklist/ })).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Acompanhamento dos técnicos' })).toHaveTextContent(
      'Em execução',
    )
    expect(screen.getByRole('link', { name: 'Consultar INS-024' })).toHaveAttribute(
      'href',
      '/inspecoes?busca=INS-024',
    )
    expect(screen.queryByRole('region', { name: 'Últimas inspeções' })).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Frota da frente' })).not.toBeInTheDocument()
    expect(screen.getByText('Somente neste dispositivo')).toBeInTheDocument()
  })

  it('filtra as atividades dos técnicos e mantém o resumo e o acesso à agenda', async () => {
    const usuario = userEvent.setup()
    localStorage.setItem(
      'flapa-agenda-v1',
      JSON.stringify([
        {
          id: 'local-1',
          frota: 'FL-001',
          categoria: 'Escavadeira',
          equipamento: 'Caterpillar 320',
          inspetor: 'João Lima',
          frente: 'Frente Norte',
          checklist: 'Operacional',
          duracaoMinutos: 30,
          programadaPara: '2026-12-01T10:30:00-03:00',
          situacao: 'PENDENTE',
        },
      ]),
    )
    renderizar()
    const panorama = screen.getByRole('region', { name: 'Acompanhamento dos técnicos' })
    const agendamento = within(panorama)
      .getByRole('link', { name: 'Ver agenda de FL-001' })
      .closest('li')!
    expect(within(agendamento).getByText('João Lima')).toBeInTheDocument()
    expect(within(agendamento).getByText(/FL-001.*Frente Norte/)).toBeInTheDocument()
    expect(within(agendamento).getByText(/01\/12/)).toBeInTheDocument()
    expect(agendamento).toHaveTextContent('Local')
    expect(within(agendamento).getByRole('link')).toHaveAttribute('href', '#agenda-inspecoes')
    const resumo = within(panorama).getByText('Atividades conhecidas').closest('p')
    const total = resumo?.textContent
    await usuario.click(within(panorama).getByRole('button', { name: 'Agendadas' }))
    expect(within(panorama).getAllByRole('listitem')).toHaveLength(1)
    expect(resumo?.textContent).toBe(total)
    await usuario.keyboard('{ArrowRight}')
    expect(within(panorama).getByRole('button', { name: 'Em execução' })).toHaveFocus()
    expect(
      within(panorama).queryByRole('link', { name: 'Ver agenda de FL-001' }),
    ).not.toBeInTheDocument()
  })

  it('apresenta estado vazio e mantém a consulta diária oculta', async () => {
    const usuario = userEvent.setup()
    renderizar()
    await usuario.click(screen.getByRole('button', { name: /Filtrar período/ }))
    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Frente' }), 'Sem frente')
    expect(
      within(screen.getByRole('region', { name: 'Atividades recentes' })).getByRole('status'),
    ).toHaveTextContent('Nenhuma atividade disponível nesta seleção.')
    expect(screen.queryByRole('region', { name: 'Situação das inspeções' })).not.toBeInTheDocument()
    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Período' }), '30')
    await usuario.click(
      within(screen.getByRole('group', { name: 'Período das conclusões' })).getByRole('button', {
        name: '30 dias',
      }),
    )
    expect(
      within(screen.getByRole('group', { name: 'Inspeções concluídas por dia' })).getAllByRole(
        'button',
      ),
    ).toHaveLength(30)
    expect(screen.queryByText('Consultar valores por dia')).not.toBeInTheDocument()
  })

  it('informa falha de leitura e permite tentar novamente sem mostrar zeros', async () => {
    const usuario = userEvent.setup()
    localStorage.setItem('flapa-ocorrencias-v1', '{')
    renderizar()
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível consultar os dados')
    expect(screen.queryByText('Não conformidades críticas abertas')).not.toBeInTheDocument()
    localStorage.removeItem('flapa-ocorrencias-v1')
    await usuario.click(screen.getByRole('button', { name: 'Carregar novamente' }))
    expect(screen.getByText('Não conformidades críticas abertas')).toBeInTheDocument()
  })

  it('mostra agenda e conclusões antes dos indicadores e do histórico', async () => {
    const usuario = userEvent.setup()
    renderizar()
    const historico = screen.getByRole('region', { name: 'Histórico da frota' })
    const agenda = screen.getByRole('region', { name: 'Agenda de inspeções' })
    const conclusoes = screen.getByRole('region', { name: 'Conclusões por dia' })
    const indicadores = screen.getByRole('region', { name: 'Indicadores operacionais da frente' })
    expect(
      agenda.compareDocumentPosition(conclusoes) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(
      conclusoes.compareDocumentPosition(indicadores) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(
      indicadores.compareDocumentPosition(historico) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(within(historico).getAllByText('Inspetor relator').length).toBeGreaterThan(0)
    expect(within(historico).getAllByText('Rafael Martins').length).toBeGreaterThan(0)
    const inativos = screen.getByRole('region', { name: 'Equipamentos inativos' })
    expect(within(inativos).getByRole('button', { name: /Carregadeira \d+/ })).toBeInTheDocument()
    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Equipamento' }), '1')
    expect(
      within(inativos).getByText('Nenhum registro conhecido neste intervalo e filtros.'),
    ).toBeInTheDocument()
    await usuario.click(within(historico).getByRole('button', { name: 'Limpar filtros' }))
    expect(within(historico).getByRole('combobox', { name: 'Equipamento' })).toHaveValue('')
    expect(within(inativos).getByRole('button', { name: /Carregadeira \d+/ })).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: /Filtrar período/ }))
    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Período' }), '0')
    await usuario.clear(screen.getByLabelText('Data inicial'))
    expect(screen.getByRole('alert')).toHaveTextContent('Informe início e término válidos')
    expect(screen.queryByRole('region', { name: 'Histórico da frota' })).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Filtrar período.*Defina um intervalo válido/ }),
    ).toBeInTheDocument()
  })

  it('oferece calendário navegável e seleção de intervalo por toque', async () => {
    const usuario = userEvent.setup()
    renderizar()
    const filtro = screen.getByRole('button', { name: /Filtrar período/ })
    expect(screen.queryByText(/na frente selecionada/)).not.toBeInTheDocument()
    await usuario.click(filtro)
    const calendario = screen.getByRole('group', { name: 'Selecionar intervalo no calendário' })
    expect(calendario).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Mês anterior' }))
    expect(within(calendario).getAllByRole('button').length).toBeGreaterThan(20)
    const primeiroDia = within(calendario).getAllByRole('button')[0]
    const segundoDia = within(calendario).getAllByRole('button')[1]
    await usuario.click(primeiroDia)
    expect(screen.getByText('Selecione a data final.')).toBeInTheDocument()
    await usuario.click(segundoDia)
    expect(screen.getByRole('combobox', { name: 'Período' })).toHaveValue('0')
    expect(primeiroDia).toHaveAttribute('aria-pressed', 'true')
    expect(segundoDia).toHaveAttribute('aria-pressed', 'true')
    await usuario.keyboard('{Escape}')
    expect(filtro).toHaveFocus()
    expect(
      screen.queryByRole('group', { name: 'Filtros do resumo do período' }),
    ).not.toBeInTheDocument()
  })

  it('abre consultas e detalhes sem expandir os outros cards e permite fechar pelo teclado', async () => {
    const usuario = userEvent.setup()
    renderizar()
    const falhas = screen.getByRole('button', {
      name: 'Consultar registros de Equipamentos com não conformidade',
    })
    const inativos = screen.getByRole('button', {
      name: 'Consultar registros de Equipamentos inativos',
    })
    expect(falhas).toHaveAttribute('aria-expanded', 'false')
    await usuario.click(falhas)
    expect(falhas).toHaveAttribute('aria-expanded', 'true')
    expect(inativos).toHaveAttribute('aria-expanded', 'false')
    const regiao = screen.getByRole('region', { name: 'Equipamentos com não conformidade' })
    const registros = within(regiao).getAllByRole('button', { name: /^Detalhar / })
    expect(registros).toHaveLength(4)
    await usuario.click(registros[0])
    expect(registros[0]).toHaveAttribute('aria-expanded', 'true')
    await usuario.keyboard('{Escape}')
    expect(registros[0]).toHaveAttribute('aria-expanded', 'false')
    expect(registros[0]).toHaveFocus()
    expect(falhas).toHaveAttribute('aria-expanded', 'true')
    await usuario.click(within(regiao).getByRole('button', { name: 'Próxima' }))
    expect(within(regiao).getByText(/^2 de \d+$/)).toBeInTheDocument()
    await usuario.click(falhas)
    expect(within(regiao).queryByRole('button', { name: /^Detalhar / })).not.toBeInTheDocument()
  })
})
