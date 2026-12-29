import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PaginaInspecoes } from '../presentation/pages/InspecoesPagina'

beforeEach(() => {
  vi.stubEnv('VITE_DATA_MODE', 'demo')
  localStorage.clear()
  sessionStorage.clear()
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

function renderizarPagina() {
  return render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <PaginaInspecoes />
    </MemoryRouter>,
  )
}

function obterNaoConformidade(codigo: string): HTMLElement {
  const cartao = screen.getByText(codigo).closest('article')
  if (!cartao) throw new Error(`Não conformidade ${codigo} não encontrada`)
  return cartao
}

describe('PaginaInspecoes', () => {
  it('leva o acesso direto aos registros sem parar na agenda', async () => {
    const scrollIntoView = vi.fn()
    const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView')
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: scrollIntoView,
    })
    try {
      render(
        <MemoryRouter initialEntries={['/inspecoes?aba=inspecoes#painel-registros']}>
          <PaginaInspecoes />
        </MemoryRouter>,
      )
      await waitFor(() => expect(scrollIntoView).toHaveBeenCalled())
      expect(scrollIntoView.mock.instances).toContain(document.getElementById('painel-registros'))
      expect(screen.getByRole('tab', { name: 'Inspeções' })).toHaveAttribute(
        'aria-selected',
        'true',
      )
    } finally {
      if (original) Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', original)
      else Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView')
    }
  })
  it('troca seções pelo painel abaixo das abas, sem gesto na barra ou em campos', () => {
    renderizarPagina()
    function deslizar(alvo: HTMLElement, dx: number, dy = 0, cancelar = false) {
      for (const [tipo, x, y] of [
        ['pointerdown', 240, 100],
        ['pointermove', 240 + dx, 100 + dy],
        [cancelar ? 'pointercancel' : 'pointerup', 240 + dx, 100 + dy],
      ] as const) {
        const evento = new MouseEvent(tipo, {
          bubbles: true,
          cancelable: true,
          clientX: x,
          clientY: y,
        })
        Object.defineProperties(evento, { pointerId: { value: 1 }, isPrimary: { value: true } })
        fireEvent(alvo, evento)
      }
    }
    const selecionada = (nome: string) =>
      expect(screen.getByRole('tab', { name: nome })).toHaveAttribute('aria-selected', 'true')
    deslizar(screen.getByRole('tablist', { name: 'Seções de inspeções' }), -120)
    selecionada('Inspeções')
    const painel = screen.getByRole('group', { name: 'Conteúdo das seções de inspeções' })
    deslizar(painel, -30)
    deslizar(painel, -120, 200)
    deslizar(painel, -120, 0, true)
    deslizar(within(painel).getByRole('searchbox'), -120)
    selecionada('Inspeções')
    deslizar(screen.getByRole('group', { name: 'Panorama de inspeções' }), -120)
    expect(screen.getByRole('tab', { name: /Não conformidades/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    deslizar(painel, 120)
    selecionada('Inspeções')
    deslizar(painel, 120)
    selecionada('Inspeções')
  })
  it('troca a situação ao arrastar o conteúdo dos registros e preserva gestos verticais', () => {
    renderizarPagina()
    const painel = screen.getByRole('region', { name: 'Lista de inspeções' })
    const filtros = within(painel).getByRole('group', { name: 'Filtrar inspeções por situação' })
    function deslizar(dx: number, dy = 0, cancelar = false, alvo?: HTMLElement) {
      for (const [tipo, x, y] of [
        ['pointerdown', 200, 100],
        ['pointermove', 200 + dx, 100 + dy],
        [cancelar ? 'pointercancel' : 'pointerup', 200 + dx, 100 + dy],
      ] as const) {
        const evento = new MouseEvent(tipo, { bubbles: true, clientX: x, clientY: y, button: 0 })
        Object.defineProperties(evento, { pointerId: { value: 1 }, isPrimary: { value: true } })
        fireEvent(alvo ?? painel.querySelector('.cartao-inspecao') ?? painel, evento)
      }
    }
    deslizar(-100, 0, false, filtros)
    expect(within(filtros).getByRole('button', { name: 'Todas' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(within(filtros).getByRole('button', { name: 'Todas' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    const resultados = screen.getByRole('group', { name: 'Resultados de inspeções' })
    deslizar(0, 120)
    deslizar(-30)
    deslizar(-100, 0, true)
    expect(within(filtros).getByRole('button', { name: 'Todas' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    deslizar(-100, 0, false, resultados)
    expect(within(filtros).getByRole('button', { name: 'Em andamento' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    deslizar(-100)
    expect(within(filtros).getByRole('button', { name: 'Aguardando validação' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    deslizar(100)
    deslizar(100)
    deslizar(100)
    expect(within(filtros).getByRole('button', { name: 'Todas' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('tab', { name: 'Inspeções' })).toHaveAttribute('aria-selected', 'true')
  })
  it('desliza o painel e os filtros de situação de forma independente e ignora movimentos verticais', () => {
    renderizarPagina()
    function deslizar(alvo: HTMLElement, dx: number, dy = 0) {
      for (const [tipo, x, y] of [
        ['pointerdown', 200, 100],
        ['pointermove', 200 + dx, 100 + dy],
        ['pointerup', 200 + dx, 100 + dy],
      ] as const) {
        const evento = new MouseEvent(tipo, { bubbles: true, clientX: x, clientY: y, button: 0 })
        Object.defineProperties(evento, { pointerId: { value: 1 }, isPrimary: { value: true } })
        fireEvent(alvo, evento)
      }
    }
    const abas = screen.getByRole('group', { name: 'Conteúdo das seções de inspeções' })
    deslizar(abas, -100)
    expect(screen.getByRole('tab', { name: /Não conformidades/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    const filtros = screen.getByRole('group', { name: 'Filtrar não conformidades por situação' })
    deslizar(filtros, -100)
    expect(within(filtros).getByRole('button', { name: 'Novas' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('tab', { name: /Não conformidades/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    deslizar(filtros, 5, 100)
    expect(within(filtros).getByRole('button', { name: 'Novas' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    deslizar(filtros, 100)
    expect(within(filtros).getByRole('button', { name: 'Todas' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    deslizar(filtros, 100)
    expect(within(filtros).getByRole('button', { name: 'Todas' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    deslizar(abas, 100)
    expect(screen.getByRole('tab', { name: 'Inspeções' })).toHaveAttribute('aria-selected', 'true')
  })
  it('mantém o card quando não consegue persistir a ocultação', async () => {
    const usuario = userEvent.setup()
    renderizarPagina()
    const acoes = screen.getByRole('group', { name: 'Ações de INS-024' })
    await usuario.click(within(acoes).getByRole('button', { name: 'Mostrar ações' }))
    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new Error('Sem espaço')
    })
    await usuario.click(within(acoes).getByRole('button', { name: 'Ocultar INS-024 nesta sessão' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível ocultar')
    expect(screen.getByText('INS-024')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Desfazer ocultação' })).not.toBeInTheDocument()
  })

  it.each(['INS-024', 'NC-024'])(
    'oculta %s na sessão pela ação lateral e permite desfazer',
    async (codigo) => {
      const usuario = userEvent.setup()
      renderizarPagina()
      if (codigo.startsWith('NC'))
        await usuario.click(screen.getByRole('tab', { name: /não conformidades/i }))
      const acoes = screen.getByRole('group', { name: `Ações de ${codigo}` })
      await usuario.click(within(acoes).getByRole('button', { name: 'Mostrar ações' }))
      await usuario.click(
        within(acoes).getByRole('button', { name: `Ocultar ${codigo} nesta sessão` }),
      )
      expect(screen.queryByRole('group', { name: `Ações de ${codigo}` })).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Desfazer ocultação' })).toBeVisible()
      await usuario.click(screen.getByRole('button', { name: 'Desfazer ocultação' }))
      expect(screen.getByRole('group', { name: `Ações de ${codigo}` })).toBeVisible()
    },
  )

  it('preserva a ocultação na sessão ao remontar e permite mostrar os registros novamente', async () => {
    const usuario = userEvent.setup()
    const pagina = renderizarPagina()
    const acoes = screen.getByRole('group', { name: 'Ações de INS-024' })
    await usuario.click(within(acoes).getByRole('button', { name: 'Mostrar ações' }))
    await usuario.click(within(acoes).getByRole('button', { name: 'Ocultar INS-024 nesta sessão' }))
    pagina.unmount()
    renderizarPagina()
    expect(screen.queryByText('INS-024')).not.toBeInTheDocument()
    expect(screen.getByText('Total de registros').closest('article')).toHaveTextContent('4')
    await usuario.click(screen.getByRole('button', { name: 'Mostrar registros ocultos' }))
    expect(screen.getByText('INS-024')).toBeVisible()
  })

  it('revela ações da inspeção por teclado sem remover o registro ao abrir detalhes', async () => {
    const usuario = userEvent.setup()
    renderizarPagina()
    const acoes = screen.getByRole('group', { name: 'Ações de INS-024' })
    within(acoes).getByRole('button', { name: 'Mostrar ações' }).focus()
    await usuario.keyboard('{Enter}')
    within(acoes).getByRole('button', { name: 'Ver detalhes de INS-024' }).focus()
    await usuario.keyboard('{Enter}')
    expect(screen.getByText('INS-024')).toBeVisible()
    expect(within(acoes).getByText('Rafael Martins')).toBeVisible()
    expect(within(acoes).getByRole('button', { name: 'Menos detalhes' })).toHaveFocus()
  })

  it('abre o tratamento pela ação lateral da NC e apresenta grupos de campos', async () => {
    const usuario = userEvent.setup()
    renderizarPagina()
    await usuario.click(screen.getByRole('tab', { name: /não conformidades/i }))
    const acoes = screen.getByRole('group', { name: 'Ações de NC-024' })
    await usuario.click(within(acoes).getByRole('button', { name: 'Mostrar ações' }))
    await usuario.click(within(acoes).getByRole('button', { name: 'Tratar NC-024' }))
    const formulario = within(acoes).getByRole('form', { name: 'Tratamento de NC-024' })
    expect(within(formulario).getByRole('group', { name: 'Responsável e prazo' })).toBeVisible()
    expect(within(formulario).getByRole('group', { name: 'Correção e evidências' })).toBeVisible()
    expect(within(formulario).getByRole('button', { name: 'Salvar tratamento' })).toBeVisible()
  })

  it('revela e recolhe informações da inspeção por Mais detalhes', async () => {
    const usuario = userEvent.setup()
    renderizarPagina()
    const card = screen.getByText('INS-024').closest('article')!
    expect(within(card).queryByText('Rafael Martins')).not.toBeInTheDocument()
    await usuario.click(within(card).getByRole('button', { name: 'Mais detalhes' }))
    expect(within(card).getByText('Rafael Martins')).toBeInTheDocument()
    expect(within(card).getByText('Hoje, 09:40')).toBeInTheDocument()
    await usuario.click(within(card).getByRole('button', { name: 'Menos detalhes' }))
    expect(within(card).queryByText('Rafael Martins')).not.toBeInTheDocument()
  })

  it('expande detalhes de NC sem esconder o acesso ao tratamento', async () => {
    const usuario = userEvent.setup()
    renderizarPagina()
    await usuario.click(screen.getByRole('tab', { name: /não conformidades/i }))
    const card = obterNaoConformidade('NC-023')
    expect(within(card).queryByText('Inspeção de origem')).not.toBeInTheDocument()
    await usuario.click(within(card).getByRole('button', { name: 'Mais detalhes' }))
    expect(within(card).getByText('Inspeção de origem')).toBeInTheDocument()
    expect(within(card).getByRole('button', { name: 'Tratar ocorrência' })).toBeInTheDocument()
  })

  it('expande informações de últimas ocorrências e mantém o tratamento', async () => {
    const usuario = userEvent.setup()
    renderizarPagina()
    await usuario.click(screen.getByRole('tab', { name: /últimas ocorrências/i }))
    const card = screen.getByRole('button', { name: 'Tratar NC-023' }).closest('tr')!
    expect(within(card).queryByText('Ana Souza')).not.toBeInTheDocument()
    await usuario.click(within(card).getByRole('button', { name: 'Mais detalhes' }))
    expect(within(card).getByText('Ana Souza')).toBeInTheDocument()
    expect(within(card).getByRole('button', { name: 'Tratar NC-023' })).toBeInTheDocument()
  })

  it('combina novos filtros de cada aba e restaura todos ao limpar', async () => {
    const usuario = userEvent.setup()
    renderizarPagina()
    await usuario.selectOptions(
      screen.getByRole('combobox', { name: 'Filtrar por equipamento ou frota' }),
      '2',
    )
    expect(screen.getByText('INS-021')).toBeInTheDocument()
    expect(screen.queryByText('INS-024')).not.toBeInTheDocument()
    await usuario.click(screen.getByRole('tab', { name: /não conformidades/i }))
    expect(screen.getByRole('combobox', { name: 'Filtrar por equipamento ou frota' })).toHaveValue(
      'TODOS',
    )
    await usuario.selectOptions(
      screen.getByRole('combobox', { name: 'Filtrar por criticidade' }),
      'CRITICA',
    )
    expect(screen.getByText('NC-024')).toBeInTheDocument()
    expect(screen.queryByText('NC-023')).not.toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Limpar filtros' }))
    expect(screen.getByText('NC-023')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Filtrar por criticidade' })).toHaveValue('TODAS')
    await usuario.click(screen.getByRole('tab', { name: 'Inspeções' }))
    expect(screen.getByRole('combobox', { name: 'Filtrar por equipamento ou frota' })).toHaveValue(
      '2',
    )
    await usuario.click(screen.getByRole('button', { name: 'Limpar filtros' }))
    expect(screen.getByText('INS-024')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Todos os períodos/ })).toBeInTheDocument()
  })

  it.each([false, true])(
    'rola até o fim em toda filtragem, com movimento reduzido=%s',
    async (reduzido) => {
      const estilo = document.createElement('style')
      estilo.textContent = '.consulta-inspecoes-redimensionavel { transition-duration: 600ms; }'
      document.head.append(estilo)
      const rolar = vi.mocked(window.scrollTo)
      const altura = vi.spyOn(document.documentElement, 'scrollHeight', 'get')
      altura.mockReturnValue(4000)
      vi.stubGlobal('matchMedia', () => ({
        matches: reduzido,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
      }))
      try {
        const usuario = userEvent.setup()
        renderizarPagina()
        const lista = screen.getByRole('region', { name: 'Lista de inspeções' })
        expect(rolar).not.toHaveBeenCalled()
        await usuario.click(within(lista).getByRole('button', { name: 'Em andamento' }))
        await waitFor(
          () =>
            expect(rolar).toHaveBeenCalledWith({
              behavior: reduzido ? 'instant' : 'smooth',
              top: 4000,
            }),
          { timeout: 250 },
        )
        if (!reduzido) {
          await waitFor(() => expect(rolar.mock.calls.length).toBeGreaterThanOrEqual(2))
          altura.mockReturnValue(4050)
          document.dispatchEvent(new Event('scrollend'))
          expect(rolar).toHaveBeenLastCalledWith({ top: 4050, behavior: 'instant' })
          altura.mockReturnValue(4000)
        }
        rolar.mockClear()
        await usuario.click(within(lista).getByRole('button', { name: 'Todas' }))
        await waitFor(() =>
          expect(rolar).toHaveBeenCalledWith({
            behavior: reduzido ? 'instant' : 'smooth',
            top: 4000,
          }),
        )
        rolar.mockClear()
        altura.mockReturnValue(2000)
        await usuario.click(within(lista).getByRole('button', { name: 'Canceladas' }))
        await waitFor(() =>
          expect(rolar).toHaveBeenCalledWith({
            behavior: reduzido ? 'instant' : 'smooth',
            top: 2000,
          }),
        )
        rolar.mockClear()
        await usuario.type(within(lista).getByRole('searchbox', { name: 'Buscar inspeção' }), 'x')
        await waitFor(() =>
          expect(rolar).toHaveBeenCalledWith({
            behavior: reduzido ? 'instant' : 'smooth',
            top: 2000,
          }),
        )
      } finally {
        estilo.remove()
        vi.unstubAllGlobals()
      }
    },
  )

  it.each([
    { aba: /não conformidades/i, busca: 'Buscar não conformidades' },
    { aba: /últimas ocorrências/i, busca: 'Buscar ocorrências' },
  ])('acompanha busca e situação na seção $busca', async ({ aba, busca }) => {
    const usuario = userEvent.setup()
    const rolar = vi.mocked(window.scrollTo)
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(3500)
    renderizarPagina()
    await usuario.click(screen.getByRole('tab', { name: aba }))
    expect(rolar).not.toHaveBeenCalled()
    await usuario.type(screen.getByRole('searchbox', { name: busca }), 'x')
    await waitFor(() => expect(rolar).toHaveBeenCalledWith({ top: 3500, behavior: 'smooth' }))
    rolar.mockClear()
    await usuario.click(screen.getByRole('button', { name: 'Novas' }))
    await waitFor(() => expect(rolar).toHaveBeenCalledWith({ top: 3500, behavior: 'smooth' }))
    if (busca === 'Buscar ocorrências') {
      rolar.mockClear()
      await usuario.selectOptions(
        screen.getByRole('combobox', { name: 'Filtrar por criticidade' }),
        'ALTA',
      )
      await waitFor(() => expect(rolar).toHaveBeenCalledWith({ top: 3500, behavior: 'smooth' }))
    }
  })

  it('anuncia o recorte e limpa busca e situação sem alterar os totais', async () => {
    const usuario = userEvent.setup()
    renderizarPagina()
    const lista = screen.getByRole('region', { name: 'Lista de inspeções' })
    expect(within(lista).getByRole('status')).toHaveTextContent('4 resultados')
    await usuario.click(within(lista).getByRole('button', { name: 'Em andamento' }))
    expect(within(lista).getByRole('status')).toHaveTextContent('1 resultado')
    await usuario.type(within(lista).getByRole('searchbox', { name: 'Buscar inspeção' }), 'ausente')
    expect(within(lista).getByRole('status')).toHaveTextContent('0 resultados')
    expect(within(lista).getByText('Nenhuma inspeção encontrada')).toBeInTheDocument()
    expect(screen.getByText('Total de registros').closest('article')).toHaveTextContent('4')
    await usuario.click(within(lista).getByRole('button', { name: 'Limpar filtros' }))
    expect(within(lista).getByRole('status')).toHaveTextContent('4 resultados')
    expect(within(lista).getByRole('button', { name: 'Todas' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(within(lista).getByRole('searchbox', { name: 'Buscar inspeção' })).toHaveValue('')
  })

  it('restaura a consulta de não conformidades após busca sem resultado', async () => {
    const usuario = userEvent.setup()
    renderizarPagina()
    await usuario.click(screen.getByRole('tab', { name: /não conformidades/i }))
    const painel = screen.getByRole('region', { name: 'Tratamento de não conformidades' })
    await usuario.click(within(painel).getByRole('button', { name: 'Aguardando verificação' }))
    await usuario.type(
      within(painel).getByRole('searchbox', { name: 'Buscar não conformidades' }),
      'ausente',
    )
    expect(within(painel).getByRole('status')).toHaveTextContent('0 resultados')
    await usuario.click(within(painel).getByRole('button', { name: 'Limpar filtros' }))
    expect(within(painel).getByRole('status')).toHaveTextContent('3 resultados')
    expect(within(painel).getByRole('searchbox', { name: 'Buscar não conformidades' })).toHaveValue(
      '',
    )
    expect(within(painel).getByRole('button', { name: 'Todas' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('abre o tratamento da ocorrência selecionada na seção de resumo', async () => {
    const usuario = userEvent.setup()
    renderizarPagina()
    await usuario.click(screen.getByRole('tab', { name: /Últimas ocorrências/ }))
    const secao = screen.getByRole('region', { name: 'Últimas ocorrências' })
    await usuario.click(within(secao).getByRole('button', { name: 'Tratar NC-023' }))
    const cartao = obterNaoConformidade('NC-023')
    expect(within(cartao).getByRole('button', { name: 'Fechar tratamento' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    expect(within(cartao).getByRole('button', { name: 'Salvar tratamento' })).toBeInTheDocument()
  })
  it('preserva os indicadores administrativos e a lista de ordens de serviço', () => {
    renderizarPagina()

    expect(screen.getByRole('heading', { name: 'Agenda da equipe', level: 1 })).toBeInTheDocument()
    expect(screen.getByText('Total de registros').closest('article')).toHaveTextContent('4')
    expect(screen.getByText('Em execução').closest('article')).toHaveTextContent('1')
    expect(screen.getByText('Inspeções finalizadas').closest('article')).toHaveTextContent('2')
    expect(screen.getByRole('region', { name: 'Lista de inspeções' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Registros de inspeção' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /ver painel/i })).not.toBeInTheDocument()
    expect(screen.queryByText('INS-023')).not.toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'Rascunhos' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /continuar checklist/i })).not.toBeInTheDocument()
  })

  it('mantém a busca e os filtros da lista de inspeções', () => {
    renderizarPagina()

    expect(screen.getByRole('heading', { name: 'Agenda da equipe' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Lista de inspeções' })).toBeInTheDocument()
    expect(screen.getByRole('searchbox', { name: /buscar inspeção/i })).toBeInTheDocument()
    expect(
      screen.getByRole('group', { name: 'Filtrar inspeções por situação' }),
    ).toBeInTheDocument()
  })

  it('filtra ordens pelo código, equipamento e situação', async () => {
    const usuario = userEvent.setup()
    renderizarPagina()
    const lista = screen.getByRole('region', { name: 'Lista de inspeções' })
    const busca = within(lista).getByRole('searchbox', { name: /buscar inspeção/i })

    await usuario.type(busca, 'INS-024')
    expect(within(lista).getByText('INS-024')).toBeInTheDocument()
    expect(within(lista).queryByText('INS-021')).not.toBeInTheDocument()

    await usuario.clear(busca)
    const cartao = within(lista).getByText('INS-024').closest('article')!
    const identificacao = within(cartao)
      .getByRole('heading', { level: 3 })
      .querySelector('strong')!.textContent!
    await usuario.type(busca, identificacao)
    expect(within(lista).getByText('INS-024')).toBeInTheDocument()
    expect(within(lista).queryByText('INS-021')).not.toBeInTheDocument()

    await usuario.clear(busca)
    await usuario.click(within(lista).getByRole('button', { name: 'Concluídas' }))
    expect(within(lista).getByText('INS-021')).toBeInTheDocument()
    expect(within(lista).queryByText('INS-024')).not.toBeInTheDocument()
  })

  it('abre a aba de não conformidades, pesquisa e filtra ocorrências', async () => {
    const user = userEvent.setup()
    renderizarPagina()

    await user.click(screen.getByRole('tab', { name: /não conformidades/i }))

    expect(screen.queryByRole('link', { name: /nova inspeção/i })).not.toBeInTheDocument()
    expect(screen.getByText('Registros').closest('article')).toHaveTextContent('3')
    expect(screen.getByText('Em aberto').closest('article')).toHaveTextContent('3')
    expect(screen.getByText('Críticas abertas').closest('article')).toHaveTextContent('1')

    const busca = screen.getByRole('searchbox', { name: /buscar não conformidades/i })
    await user.type(busca, 'lanterna')
    expect(screen.getByText('NC-023')).toBeInTheDocument()
    expect(screen.queryByText('NC-024')).not.toBeInTheDocument()

    await user.clear(busca)
    await user.click(screen.getByRole('button', { name: 'Aguardando verificação' }))
    expect(screen.getByText('NC-022')).toBeInTheDocument()
    expect(screen.queryByText('NC-023')).not.toBeInTheDocument()

    await user.type(busca, 'inexistente')
    expect(screen.getByText('Nenhuma não conformidade encontrada')).toBeInTheDocument()
  })

  it('exige verificação antes de resolver uma ocorrência crítica', async () => {
    const user = userEvent.setup()
    renderizarPagina()
    await user.click(screen.getByRole('tab', { name: /não conformidades/i }))
    expect(screen.queryByRole('note')).not.toBeInTheDocument()

    const cartao = obterNaoConformidade('NC-024')
    expect(within(cartao).queryByText('Possível impedimento de uso.')).not.toBeInTheDocument()
    await user.click(within(cartao).getByRole('button', { name: /tratar ocorrência/i }))
    await user.selectOptions(within(cartao).getByLabelText('Situação'), 'RESOLVIDA')
    await user.click(within(cartao).getByRole('button', { name: /salvar tratamento/i }))

    expect(within(cartao).getByRole('alert')).toHaveTextContent(
      /registre a verificação da correção/i,
    )

    await user.click(within(cartao).getByLabelText(/correção verificada/i))
    await user.clear(within(cartao).getByLabelText('Ação corretiva'))
    await user.type(within(cartao).getByLabelText('Ação corretiva'), 'Mangueira substituída')
    await user.click(within(cartao).getByRole('button', { name: /salvar tratamento/i }))

    expect(screen.getByText(/tratamento atualizado neste dispositivo/i)).toBeInTheDocument()
    expect(within(cartao).queryByRole('alert')).not.toBeInTheDocument()
    expect(within(cartao).getByText(/situação alterada para resolvida/i)).toBeInTheDocument()
  })

  it('registra o encaminhamento de segurança e permite fechar o tratamento', async () => {
    const user = userEvent.setup()
    renderizarPagina()
    await user.click(screen.getByRole('tab', { name: /não conformidades/i }))

    const cartao = obterNaoConformidade('NC-024')
    await user.click(within(cartao).getByRole('button', { name: /tratar ocorrência/i }))
    const encaminhar = within(cartao).getByRole('button', { name: /registrar encaminhamento/i })
    await user.click(encaminhar)

    expect(screen.getByText(/encaminhamento registrado neste dispositivo/i)).toBeInTheDocument()
    expect(
      within(cartao).getByRole('button', { name: /encaminhamento registrado/i }),
    ).toBeDisabled()
    expect(
      within(cartao).getByText(/encaminhamento registrado para a autoridade/i),
    ).toBeInTheDocument()

    await user.click(within(cartao).getByRole('button', { name: /fechar tratamento/i }))
    expect(within(cartao).queryByRole('form')).not.toBeInTheDocument()
  })
})
