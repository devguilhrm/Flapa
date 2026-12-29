import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CardAgenda } from '../presentation/components/CardAgenda'

beforeEach(() => {
  vi.stubEnv('VITE_DATA_MODE', 'demo')
  localStorage.removeItem('flapa-agenda-v1')
  localStorage.removeItem('flapa-agenda-exemplos-v1')
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-26T12:00:00-03:00'))
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('Card de agenda', () => {
  it('mantém as ações de deslizar desativadas e permite abrir os detalhes pelo resumo', async () => {
    const usuario = userEvent.setup()
    render(<CardAgenda />)
    const card = screen.getByRole('group', { name: 'Ações da inspeção EXC-200' })
    expect(within(card).queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument()
    const resumo = within(card).getByRole('button', { name: /Detalhar agendamento/ })
    for (const [tipo, x] of [
      ['pointerdown', 300],
      ['pointermove', 110],
      ['pointerup', 110],
    ] as const) {
      const evento = new MouseEvent(tipo, {
        bubbles: true,
        cancelable: true,
        clientX: x,
        clientY: 100,
        button: 0,
      })
      Object.defineProperties(evento, { pointerId: { value: 1 }, pointerType: { value: 'mouse' } })
      fireEvent(resumo, evento)
    }
    expect(resumo).toHaveAttribute('aria-expanded', 'false')
    expect(within(card).queryByRole('button', { name: 'Excluir' })).not.toBeInTheDocument()
    expect(within(card).queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument()
    await usuario.click(resumo)
    expect(resumo).toHaveAttribute('aria-expanded', 'true')
  })
  it('permite revelar as ações por teclado com o gesto desativado', async () => {
    const usuario = userEvent.setup()
    render(<CardAgenda />)
    const card = screen.getByRole('group', { name: 'Ações da inspeção EXC-200' })
    const revelar = within(card).getByRole('button', { name: 'Mostrar ações' })
    revelar.focus()
    await usuario.keyboard('{ArrowLeft}')
    expect(revelar).toHaveAttribute('tabindex', '0')
    expect(within(card).getByRole('button', { name: 'Editar' })).toBeInTheDocument()
    expect(within(card).getByRole('button', { name: 'Excluir' })).toBeInTheDocument()
    await usuario.click(within(card).getByRole('button', { name: 'Editar' }))
    expect(
      screen.getByRole('form', { name: 'Editar inspeção de exemplo de EXC-200' }),
    ).toBeInTheDocument()
  })
  it('permite revelar por clique, excluir e desfazer com o gesto desativado', async () => {
    const usuario = userEvent.setup()
    render(<CardAgenda />)
    const card = screen.getByRole('group', { name: 'Ações da inspeção EXC-200' })
    await usuario.click(within(card).getByRole('button', { name: 'Mostrar ações' }))
    await usuario.click(within(card).getByRole('button', { name: 'Excluir' }))
    await screen.findByText('Inspeção removida')
    expect(
      screen.queryByRole('group', { name: 'Ações da inspeção EXC-200' }),
    ).not.toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(screen.getByRole('group', { name: 'Ações da inspeção EXC-200' })).toBeInTheDocument()
  })
  it('filtra a lista ao selecionar uma faixa do gráfico e permite limpar', async () => {
    const usuario = userEvent.setup()
    render(<CardAgenda />)
    const grafico = within(screen.getByRole('group', { name: 'Distribuição Todas' }))
    const faixa = grafico.getAllByRole('button').find((botao) => !botao.hasAttribute('disabled'))!
    const quantidade = Number(faixa.getAttribute('aria-label')?.match(/^Ver (\d+)/)?.[1])
    await usuario.click(faixa)
    expect(faixa).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getAllByRole('button', { name: /Detalhar agendamento/ })).toHaveLength(quantidade)
    await usuario.click(screen.getByRole('button', { name: 'Limpar filtro' }))
    expect(screen.getAllByRole('button', { name: /Detalhar agendamento/ })).toHaveLength(6)
  })
  it('mostra ações nos exemplos e permite editar, remover e desfazer', async () => {
    const usuario = userEvent.setup()
    render(<CardAgenda />)
    await usuario.click(screen.getByRole('button', { name: 'Editar inspeção de EXC-200' }))
    const form = within(screen.getByRole('form', { name: 'Editar inspeção de exemplo de EXC-200' }))
    await usuario.clear(form.getByLabelText('Inspetor'))
    await usuario.type(form.getByLabelText('Inspetor'), 'Marina Costa')
    await usuario.click(form.getByRole('button', { name: 'Salvar alterações' }))
    expect(screen.getByText('Marina Costa')).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(screen.getAllByText('Rafael Martins').length).toBeGreaterThan(0)
    await usuario.click(screen.getByRole('button', { name: 'Remover inspeção de EXC-200' }))
    await screen.findByText('Inspeção removida')
    expect(
      screen.queryByRole('button', { name: 'Editar inspeção de EXC-200' }),
    ).not.toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(screen.getByRole('button', { name: 'Editar inspeção de EXC-200' })).toBeInTheDocument()
  })
  it('edita, remove e desfaz alterações de um agendamento local', async () => {
    const usuario = userEvent.setup()
    const item = {
      id: 'local-1',
      equipamentoId: '1',
      frota: 'FL-001',
      categoria: 'Escavadeira',
      equipamento: 'Caterpillar 320',
      inspetor: 'Ana Souza',
      frente: 'Norte',
      checklist: 'Operacional',
      duracaoMinutos: 30,
      programadaPara: '2026-11-27T10:00:00-03:00',
      situacao: 'PENDENTE',
    }
    localStorage.setItem('flapa-agenda-v1', JSON.stringify([item]))
    const equipamentos = [
      {
        id: '1',
        frota: 'FL-001',
        categoria: 'Escavadeira',
        fabricante: 'Caterpillar',
        modelo: '320',
        frenteAtual: 'Norte',
        ativo: true,
      },
    ]
    const modelos = [
      { id: 'm', nome: 'Operacional', categoria: 'Escavadeira', status: 'PUBLICADO' },
    ]
    render(<CardAgenda equipamentos={equipamentos} modelos={modelos} />)
    await usuario.click(screen.getByRole('button', { name: 'Data' }))
    fireEvent.change(screen.getByLabelText('Data da agenda'), { target: { value: '2026-11-27' } })
    await usuario.click(screen.getByRole('button', { name: 'Editar inspeção de FL-001' }))
    const form = within(screen.getByRole('form', { name: 'Editar inspeção agendada' }))
    expect(form.getByLabelText('Inspetor')).toHaveValue('Ana Souza')
    await usuario.clear(form.getByLabelText('Inspetor'))
    await usuario.type(form.getByLabelText('Inspetor'), 'Bruna Lima')
    await usuario.click(form.getByRole('button', { name: 'Salvar alterações' }))
    expect(JSON.parse(localStorage.getItem('flapa-agenda-v1') ?? '[]')[0].inspetor).toBe(
      'Bruna Lima',
    )
    await usuario.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(JSON.parse(localStorage.getItem('flapa-agenda-v1') ?? '[]')[0].inspetor).toBe(
      'Ana Souza',
    )
    await usuario.click(screen.getByRole('button', { name: 'Remover inspeção de FL-001' }))
    await screen.findByText('Inspeção removida')
    expect(JSON.parse(localStorage.getItem('flapa-agenda-v1') ?? '[]')).toHaveLength(0)
    await usuario.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(JSON.parse(localStorage.getItem('flapa-agenda-v1') ?? '[]')).toHaveLength(1)
  })
  it('filtra a distribuição sem alterar o total da agenda', async () => {
    const usuario = userEvent.setup()
    render(<CardAgenda />)
    const filtros = within(screen.getByRole('group', { name: 'Filtrar distribuição de inspeções' }))
    const total = screen.getByText('inspeções agendadas').previousElementSibling?.textContent
    await usuario.click(filtros.getByRole('button', { name: 'Finalizadas' }))
    expect(filtros.getByRole('button', { name: 'Finalizadas' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('group', { name: 'Distribuição Finalizadas' })).toBeInTheDocument()
    expect(screen.getByText('inspeções agendadas').previousElementSibling?.textContent).toBe(total)
    await usuario.click(filtros.getByRole('button', { name: 'Atrasadas' }))
    expect(screen.getByRole('group', { name: 'Distribuição Atrasadas' })).toBeInTheDocument()
  })
  it('abre hoje, oferece paginação, detalhe e troca de semana e mês por teclado', async () => {
    const usuario = userEvent.setup()
    render(<CardAgenda />)
    expect(screen.getByRole('heading', { name: 'Inspeções de hoje' })).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Reproduzir animação da agenda' }),
    ).not.toBeInTheDocument()
    const detalhes = screen.getAllByRole('button', { name: /Detalhar agendamento/ })
    expect(detalhes).toHaveLength(6)
    await usuario.click(detalhes[0])
    expect(detalhes[0]).toHaveAttribute('aria-expanded', 'true')
    await usuario.keyboard('{Escape}')
    expect(detalhes[0]).toHaveFocus()
    expect(detalhes[0]).toHaveAttribute('aria-expanded', 'false')
    await usuario.click(
      within(screen.getByRole('navigation', { name: 'Paginação da agenda' })).getByRole('button', {
        name: 'Próxima',
      }),
    )
    expect(screen.getByText('2 de 2')).toBeInTheDocument()
    const periodos = within(screen.getByRole('group', { name: 'Período da agenda' }))
    await usuario.click(periodos.getByRole('button', { name: 'Semana' }))
    expect(screen.getByRole('heading', { name: 'Inspeções da semana' })).toBeInTheDocument()
    await usuario.keyboard('{ArrowRight}')
    expect(periodos.getByRole('button', { name: 'Mês' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('heading', { name: 'Inspeções do mês' })).toBeInTheDocument()
  })

  it('consulta uma data específica, exibe vazio, valida ausência e respeita a frente', async () => {
    const usuario = userEvent.setup()
    const { rerender } = render(<CardAgenda />)
    await usuario.click(screen.getByRole('button', { name: 'Data' }))
    fireEvent.change(screen.getByLabelText('Data da agenda'), { target: { value: '2040-01-01' } })
    expect(screen.getByText('Nenhuma inspeção agendada para esta seleção.')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Data da agenda'), { target: { value: '' } })
    expect(screen.getByRole('alert')).toHaveTextContent('Selecione uma data válida')
    await usuario.click(screen.getByRole('button', { name: 'Hoje' }))
    rerender(<CardAgenda frente="Sem frente" />)
    expect(screen.getByText('Nenhuma inspeção agendada para esta seleção.')).toBeInTheDocument()
  })

  it('agenda pela interface, abre a data escolhida e mantém o registro após remontar', async () => {
    const usuario = userEvent.setup()
    const aoSalvarAgendamento = vi.fn()
    const equipamentos = [
      {
        id: '1',
        frota: 'FL-001',
        categoria: 'Escavadeira',
        fabricante: 'Caterpillar',
        modelo: '320',
        frenteAtual: 'Frente Norte',
        ativo: true,
      },
    ]
    const modelos = [
      { id: 'modelo-1', nome: 'Operacional', categoria: 'Escavadeira', status: 'PUBLICADO' },
    ]
    const { unmount } = render(
      <CardAgenda
        equipamentos={equipamentos}
        modelos={modelos}
        aoSalvarAgendamento={aoSalvarAgendamento}
      />,
    )
    const acao = screen.getByRole('button', { name: 'Agendar inspeção' })
    await usuario.click(acao)
    const form = within(screen.getByRole('form', { name: 'Nova inspeção agendada' }))
    await usuario.click(form.getByRole('button', { name: 'Salvar agendamento' }))
    expect(
      screen.queryByText(/Agendamento de FL-001 salvo neste dispositivo/),
    ).not.toBeInTheDocument()
    expect(aoSalvarAgendamento).not.toHaveBeenCalled()
    await usuario.selectOptions(form.getByLabelText('Equipamento'), '1')
    expect(form.getByLabelText('Checklist')).toHaveValue('modelo-1')
    await usuario.type(form.getByLabelText('Inspetor'), 'Ana Souza')
    fireEvent.change(form.getByLabelText('Data', { exact: true }), {
      target: { value: '2026-11-27' },
    })
    fireEvent.change(form.getByLabelText('Horário'), { target: { value: '10:30' } })
    await usuario.click(form.getByRole('button', { name: 'Salvar agendamento' }))
    const confirmacao = screen
      .getByText(/Agendamento de FL-001 salvo neste dispositivo/)
      .closest('[role="status"]')
    expect(confirmacao?.querySelector('.t-success-check')).toBeInTheDocument()
    expect(aoSalvarAgendamento).toHaveBeenCalledOnce()
    expect(acao).toHaveFocus()
    expect(
      screen.getByRole('button', { name: /Detalhar agendamento de FL-001 às 10:30/ }),
    ).toBeInTheDocument()
    unmount()
    render(<CardAgenda />)
    await usuario.click(screen.getByRole('button', { name: 'Data' }))
    fireEvent.change(screen.getByLabelText('Data da agenda'), { target: { value: '2026-11-27' } })
    expect(
      screen.getByRole('button', { name: /Detalhar agendamento de FL-001 às 10:30/ }),
    ).toBeInTheDocument()
  })
})
