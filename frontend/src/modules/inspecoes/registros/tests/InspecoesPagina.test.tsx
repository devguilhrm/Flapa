import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { PaginaInspecoes } from '../presentation/pages/InspecoesPagina'

beforeEach(() => localStorage.clear())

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

    const cartao = obterNaoConformidade('NC-024')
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
