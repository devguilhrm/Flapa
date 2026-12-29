import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PaginaChecklist } from '../presentation/pages/ChecklistPagina'

vi.mock('motion/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('motion/react')>()),
  useReducedMotion: () => true,
}))

const codigoPrimeiroItem = 'ESCAVADEIRA-PNEUS-RODAS-DEMO'
const chaveRascunhoEscavadeira = 'flapa-checklist-rascunho-checklist-escavadeira-1'

function obterItem(codigo: string): HTMLElement {
  const item = screen.getByRole('group', { name: `Resposta para ${codigo}` }).closest('article')
  if (!item) throw new Error(`Item ${codigo} não encontrado`)
  return item
}

function renderChecklist(caminho = '/checklist') {
  return render(
    <MemoryRouter
      initialEntries={[caminho]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <PaginaChecklist />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    callback(0)
    return 1
  })
})

describe('PaginaChecklist', () => {
  it('arrasta pelo cabeçalho do grupo e troca a pergunta ao soltar sem mover a página', async () => {
    const user = userEvent.setup()
    renderChecklist()
    await user.click(within(obterItem(codigoPrimeiroItem)).getByLabelText('Conforme'))
    const ponteiro = (tipo: string, x: number) => {
      const area = within(screen.getByRole('region', { name: 'Preenchimento' })).getByRole(
        'heading',
        { level: 2 },
      )
      const evento = new MouseEvent(tipo, {
        bubbles: true,
        cancelable: true,
        clientX: x,
        clientY: 100,
        button: 0,
      })
      Object.defineProperties(evento, {
        pointerId: { value: 1 },
        pointerType: { value: 'mouse' },
        isPrimary: { value: true },
      })
      fireEvent(area, evento)
    }
    ponteiro('pointerdown', 300)
    ponteiro('pointermove', 120)
    expect(
      screen.getByRole('group', { name: `Resposta para ${codigoPrimeiroItem}` }),
    ).toBeInTheDocument()
    ponteiro('pointerup', 120)
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: `Resposta para ${codigoPrimeiroItem}` }),
      ).not.toBeInTheDocument(),
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Checklist' })).toBeInTheDocument()
    ponteiro('pointerdown', 120)
    ponteiro('pointermove', 300)
    ponteiro('pointerup', 300)
    await waitFor(() =>
      expect(within(obterItem(codigoPrimeiroItem)).getByLabelText('Conforme')).toBeChecked(),
    )
    expect(window.scrollTo).not.toHaveBeenCalled()
  })
  it('não exibe a barra de pendências nem o botão de salvar rascunho', () => {
    renderChecklist()
    expect(screen.queryByRole('region', { name: 'Rascunho e pendências' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Salvar rascunho' })).not.toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toBeInTheDocument()
  })
  it('apresenta o título do progresso e os requisitos em uma caixa própria', () => {
    renderChecklist()
    expect(screen.getByRole('heading', { name: 'Preenchimento' })).toBeInTheDocument()
    const aviso = screen.getByRole('note', { name: 'Requisitos do preenchimento' })
    expect(within(aviso).getByText(/requisitos pendentes/)).toBeInTheDocument()
    expect(within(aviso).getByText('Confira observações e evidências.')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
  })
  it.each(['Conforme', 'Não conforme', 'Não aplicável'])(
    'limpa %s ao tocar novamente e permite selecionar outra resposta',
    async (rotulo) => {
      const user = userEvent.setup()
      renderChecklist()
      const item = obterItem(codigoPrimeiroItem)
      const opcao = within(item).getByLabelText(rotulo)
      await user.click(opcao)
      expect(opcao).toBeChecked()
      await user.click(opcao)
      expect(opcao).not.toBeChecked()
      expect(screen.getByText('0 de 6 itens respondidos')).toBeInTheDocument()
      await user.click(within(item).getByLabelText('Conforme'))
      expect(within(item).getByLabelText('Conforme')).toBeChecked()
    },
  )
  it('exibe as perguntas sem o botão de filtrar somente pendentes', () => {
    renderChecklist()
    expect(screen.queryByRole('button', { name: 'Só pendentes' })).not.toBeInTheDocument()
    expect(screen.getByRole('group', { name: `Resposta para ${codigoPrimeiroItem}` })).toBeVisible()
  })
  it('seleciona equipamento por teclado e cancela a abertura sem alterar a escolha', async () => {
    const user = userEvent.setup()
    renderChecklist()
    const seletor = screen.getByRole('combobox', { name: 'Equipamento' })
    seletor.focus()
    await user.keyboard('{ArrowDown}{End}{Enter}')
    expect(seletor).toHaveTextContent('FL-002')
    expect(seletor).toHaveAttribute('aria-expanded', 'false')
    expect(seletor).toHaveFocus()
    await user.keyboard('{ArrowDown}{Home}{Escape}')
    expect(seletor).toHaveTextContent('FL-002')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    await user.click(seletor)
    await user.click(screen.getByRole('heading', { level: 1, name: 'Checklist' }))
    expect(seletor).toHaveAttribute('aria-expanded', 'false')
  })
  it('oferece anexo opcional junto da observação conforme e justifica não aplicável', async () => {
    const user = userEvent.setup()
    renderChecklist()
    const item = obterItem(codigoPrimeiroItem)
    await user.click(within(item).getByLabelText('Conforme'))
    await user.click(within(item).getByRole('button', { name: 'Adicionar observação' }))
    const arquivo = new File(['imagem'], 'referencia.jpg', {
      type: 'image/jpeg',
    })
    await user.upload(within(item).getByLabelText('Anexar evidência (opcional)'), arquivo)
    expect(within(item).getByText('Arquivo selecionado: referencia.jpg')).toBeInTheDocument()
    await user.click(within(item).getByLabelText('Não aplicável'))
    const observacao = within(item).getByRole('textbox', {
      name: 'Observação (opcional)',
    })
    expect(observacao).not.toBeRequired()
    expect(within(item).getByText('Justifique com observação ou foto.')).toBeInTheDocument()
    expect(within(item).getByText('Justifique por que o item não se aplica.')).toBeInTheDocument()
    await user.type(observacao, 'Componente ausente neste modelo.')
    expect(
      within(item).queryByText('Justifique por que o item não se aplica.'),
    ).not.toBeInTheDocument()
    expect(within(item).getByLabelText('Anexar evidência (opcional)')).not.toBeRequired()
  })
  it('permite cancelar e reabrir observação opcional preservando o texto', async () => {
    const user = userEvent.setup()
    renderChecklist()
    const item = obterItem(codigoPrimeiroItem)
    await user.click(within(item).getByLabelText('Conforme'))
    await user.click(within(item).getByRole('button', { name: 'Adicionar observação' }))
    await user.type(
      within(item).getByRole('textbox', { name: 'Observação (opcional)' }),
      'Conferido no local',
    )
    const cancelar = within(item).getByRole('button', {
      name: 'Cancelar observação',
    })
    expect(cancelar).toHaveAttribute('aria-expanded', 'true')
    await user.click(cancelar)
    expect(within(item).queryByRole('textbox')).not.toBeInTheDocument()
    await user.click(within(item).getByRole('button', { name: 'Adicionar observação' }))
    expect(within(item).getByRole('textbox', { name: 'Observação (opcional)' })).toHaveValue(
      'Conferido no local',
    )
    expect(within(item).getByLabelText('Conforme')).toBeChecked()
  })
  it('navega pelos grupos com teclado e conserva respostas ao retornar', async () => {
    const user = userEvent.setup()
    renderChecklist()
    await user.click(within(obterItem(codigoPrimeiroItem)).getByLabelText('Conforme'))
    await user.click(screen.getByRole('button', { name: /Iluminação/ }))
    expect(screen.getByRole('heading', { level: 2, name: 'Iluminação' })).toBeInTheDocument()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('heading', { level: 2, name: 'Segurança' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Pneus e rodas/ }))
    expect(within(obterItem(codigoPrimeiroItem)).getByLabelText('Conforme')).toBeChecked()
  })
  it('exibe somente equipamentos ativos e permite trocar o equipamento', async () => {
    const user = userEvent.setup()
    renderChecklist()

    const seletorEquipamento = screen.getByRole('combobox', {
      name: /equipamento/i,
    })
    await user.click(seletorEquipamento)
    const lista = screen.getByRole('listbox', { name: 'Equipamento' })
    expect(within(lista).getAllByRole('option')).toHaveLength(2)
    expect(within(lista).queryByRole('option', { name: /FL-003/i })).not.toBeInTheDocument()
    expect(screen.getByText('Inspeção geral de escavadeira')).toBeInTheDocument()

    await user.click(screen.getByRole('option', { name: /FL-002/ }))

    expect(seletorEquipamento).toHaveTextContent('FL-002')
    expect(screen.getByText('Inspeção geral de escavadeira')).toBeInTheDocument()
  })

  it('atualiza o progresso e a quantidade de itens pendentes', async () => {
    const user = userEvent.setup()
    renderChecklist()

    expect(screen.getByText('0 de 6 itens respondidos')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')

    const primeiroItem = obterItem(codigoPrimeiroItem)
    await user.click(within(primeiroItem).getByLabelText('Conforme'))

    expect(screen.getByText('1 de 6 itens respondidos')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '17')
  })

  it('permite registrar observação e evidência em uma não conformidade', async () => {
    const user = userEvent.setup()
    renderChecklist()

    const primeiroItem = obterItem(codigoPrimeiroItem)
    expect(within(primeiroItem).queryByLabelText(/observação necessária/i)).not.toBeInTheDocument()

    await user.click(within(primeiroItem).getByLabelText('Não conforme'))
    const observacao = within(primeiroItem).getByLabelText(/observação necessária/i)
    await user.type(observacao, 'Vazamento identificado na inspeção')

    const arquivo = new File(['evidência'], 'vazamento.jpg', {
      type: 'image/jpeg',
    })
    await user.upload(within(primeiroItem).getByLabelText(/anexar evidência/i), arquivo)

    expect(observacao).toHaveValue('Vazamento identificado na inspeção')
    expect(
      within(primeiroItem).getByText(/arquivo selecionado: vazamento.jpg/i),
    ).toBeInTheDocument()
  })

  it('restaura respostas de um rascunho existente', () => {
    localStorage.setItem(
      chaveRascunhoEscavadeira,
      JSON.stringify({
        'escavadeira-pneus-rodas-item-demo': { condicao: 'NAO_APLICAVEL', observacao: '' },
      }),
    )
    renderChecklist()
    expect(screen.getByText('1 de 6 itens respondidos')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '17')
    expect(
      within(obterItem(codigoPrimeiroItem)).getByRole('radio', { name: /aplic/ }),
    ).toBeChecked()
  })

  it('mantém rascunhos independentes para cada equipamento', async () => {
    const user = userEvent.setup()
    renderChecklist()

    const primeiroItem = obterItem(codigoPrimeiroItem)
    await user.click(within(primeiroItem).getByLabelText('Conforme'))

    const seletorEquipamento = screen.getByRole('combobox', {
      name: /equipamento/i,
    })
    await user.click(seletorEquipamento)
    await user.click(screen.getByRole('option', { name: /FL-002/ }))
    expect(screen.getByText('0 de 6 itens respondidos')).toBeInTheDocument()

    const itemSegundoEquipamento = obterItem(codigoPrimeiroItem)
    await user.click(within(itemSegundoEquipamento).getByLabelText('Não aplicável'))
    expect(screen.getByText('1 de 6 itens respondidos')).toBeInTheDocument()

    await user.click(seletorEquipamento)
    await user.click(screen.getByRole('option', { name: /FL-001/ }))
    expect(screen.getByText('0 de 6 itens respondidos')).toBeInTheDocument()
  })
})
