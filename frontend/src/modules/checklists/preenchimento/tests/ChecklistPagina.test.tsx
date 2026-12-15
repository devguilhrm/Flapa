import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { persistenciaPreenchimento } from '../../../../app/composicao/preenchimento'
import { PaginaChecklist } from '../presentation/pages/ChecklistPagina'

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
  it('exibe as perguntas sem o botão de filtrar somente pendentes', () => {
    renderChecklist()
    expect(screen.queryByRole('button', { name: 'Só pendentes' })).not.toBeInTheDocument()
    expect(screen.getByRole('group', { name: `Resposta para ${codigoPrimeiroItem}` })).toBeVisible()
  })
  it('mostra o aviso e a ação de salvar antes do preenchimento', () => {
    renderChecklist()
    const acoes = screen.getByRole('region', { name: 'Rascunho e pendências' })
    expect(within(acoes).getByRole('status')).toHaveTextContent(
      'Salve para conservar suas respostas.',
    )
    expect(within(acoes).getByRole('button', { name: 'Salvar rascunho' })).toBeEnabled()
    const preenchimento = screen.getByRole('region', { name: 'Preenchimento' })
    expect(
      acoes.compareDocumentPosition(preenchimento) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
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
      name: 'Observação obrigatória',
    })
    expect(observacao).toBeRequired()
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
  it('informa falha de persistência e conserva a resposta preenchida', async () => {
    const user = userEvent.setup()
    const salvar = vi
      .spyOn(persistenciaPreenchimento, 'salvarLocal')
      .mockRejectedValueOnce(new Error('Armazenamento indisponível'))
    renderChecklist()
    const item = obterItem(codigoPrimeiroItem)
    await user.click(within(item).getByLabelText('Conforme'))
    await user.click(screen.getByRole('button', { name: 'Salvar rascunho' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Armazenamento indisponível')
    expect(within(item).getByLabelText('Conforme')).toBeChecked()
    expect(window.scrollTo).not.toHaveBeenCalled()
    salvar.mockRestore()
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
    expect(screen.getByText('6 itens pendentes')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')

    const primeiroItem = obterItem(codigoPrimeiroItem)
    await user.click(within(primeiroItem).getByLabelText('Conforme'))

    expect(screen.getByText('1 de 6 itens respondidos')).toBeInTheDocument()
    expect(screen.getByText('5 itens pendentes')).toBeInTheDocument()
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

  it('salva o rascunho, mostra o aviso e restaura as respostas', async () => {
    const user = userEvent.setup()
    const primeiraRenderizacao = renderChecklist()

    const primeiroItem = obterItem(codigoPrimeiroItem)
    await user.click(within(primeiroItem).getByLabelText('Não aplicável'))
    await user.click(screen.getAllByRole('button', { name: /salvar rascunho/i })[0])

    expect(screen.getByRole('status')).toHaveTextContent(/rascunho salvo neste navegador/i)
    expect(window.scrollTo).not.toHaveBeenCalled()
    expect(JSON.parse(localStorage.getItem(chaveRascunhoEscavadeira) ?? '{}')).toMatchObject({
      'escavadeira-pneus-rodas-item-demo': {
        condicao: 'NAO_APLICAVEL',
        observacao: '',
      },
    })

    primeiraRenderizacao.unmount()
    renderChecklist()

    expect(screen.getByText('1 de 6 itens respondidos')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '17')
    expect(
      screen.getByLabelText('Não aplicável', {
        selector: `input[name="resposta-escavadeira-pneus-rodas-item-demo"]`,
      }),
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
