import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { checklistService } from '../../../../app/composicao/modelos-checklist'
import { PaginaChecklistInspecao } from '../presentation/pages/ChecklistInspecaoPagina'

const idInspecao = 'demo-1'
const chaveRascunho = `flapa-checklist-inspecao-${idInspecao}`

function renderPagina() {
  return render(
    <MemoryRouter initialEntries={[`/inspecoes/${idInspecao}/checklist`]}>
      <Routes>
        <Route path="/inspecoes/:inspecaoId/checklist" element={<PaginaChecklistInspecao />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(
    'flapa-preferencias-interface',
    JSON.stringify({ salvarRascunhoAutomaticamente: false }),
  )
})

afterEach(() => vi.restoreAllMocks())

describe('Checklist da inspeção', () => {
  it('não anuncia rascunho salvo enquanto a edição está pendente', async () => {
    const user = userEvent.setup()
    renderPagina()
    const grupo = await screen.findByRole('group', {
      name: /resposta para ESCAVADEIRA-PNEUS-RODAS-DEMO/i,
    })
    await user.click(within(grupo).getByLabelText('Conforme'))
    expect(screen.queryByText('Rascunho salvo neste dispositivo')).not.toBeInTheDocument()
    expect(screen.getByText('Rascunho neste dispositivo · Alterações pendentes')).toBeVisible()
    await user.click(screen.getAllByRole('button', { name: /salvar rascunho/i })[0])
    expect(await screen.findByText('Rascunho salvo neste dispositivo')).toBeVisible()
  })

  it('carrega inspeção, revisão e modelo demonstrativos pela rota própria', async () => {
    renderPagina()

    expect(
      await screen.findByRole('heading', { name: 'Inspeção geral de escavadeira' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/INS-024/)).toBeInTheDocument()
    expect(screen.getByText('Rascunho salvo neste dispositivo')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
  })

  it('só apresenta o selo obrigatório e a opção não aplicável conforme as regras do item', async () => {
    const original = checklistService.buscarModeloPorCategoria
    vi.spyOn(checklistService, 'buscarModeloPorCategoria').mockImplementation((categoria) => {
      const modelo = original.call(checklistService, categoria)
      if (!modelo) return modelo
      modelo.grupos[0].itens[0].obrigatorio = false
      modelo.grupos[0].itens[0].permiteNa = false
      return modelo
    })
    renderPagina()

    const item = (await screen.findAllByText(/ESCAVADEIRA-PNEUS-RODAS-DEMO/))[0]
    const artigo = item.closest('article')
    if (!artigo) throw new Error('Item do checklist não foi renderizado')
    expect(within(artigo).queryByText(/Obrigatório/)).not.toBeInTheDocument()
    expect(within(artigo).queryByLabelText('Não aplicável')).not.toBeInTheDocument()
  })

  it('oferece observação ou foto como justificativa de não aplicável', async () => {
    const pessoa = userEvent.setup()
    renderPagina()
    const grupo = await screen.findByRole('group', {
      name: /resposta para ESCAVADEIRA-PNEUS-RODAS-DEMO/i,
    })
    await pessoa.click(within(grupo).getByLabelText('Não aplicável'))
    const artigo = grupo.closest('article')!
    expect(
      within(artigo).getByRole('textbox', { name: 'Observação (opcional)' }),
    ).not.toBeRequired()
    expect(within(artigo).getByText('Justifique com observação ou foto.')).toBeVisible()
  })

  it('salva e restaura o rascunho com a versão local', async () => {
    const user = userEvent.setup()
    const pagina = renderPagina()
    const item = await screen.findByRole('group', {
      name: /resposta para ESCAVADEIRA-PNEUS-RODAS-DEMO/i,
    })
    await user.click(within(item).getByLabelText('Não conforme'))
    await user.type(screen.getByLabelText(/observação obrigatória/i), 'Vazamento identificado')
    await user.click(screen.getAllByRole('button', { name: /salvar rascunho/i })[0])

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Salvo'))
    expect(JSON.parse(localStorage.getItem(chaveRascunho) ?? '{}')).toMatchObject({
      versaoLock: 2,
      respostas: {
        'escavadeira-pneus-rodas-item-demo': {
          condicao: 'NAO_CONFORME',
          observacao: 'Vazamento identificado',
        },
      },
    })

    pagina.unmount()
    renderPagina()
    expect(await screen.findByLabelText('Progresso do checklist')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '17')
    const primeiroGrupo = screen.getByRole('group', {
      name: /resposta para ESCAVADEIRA-PNEUS-RODAS-DEMO/i,
    })
    expect(within(primeiroGrupo).getByLabelText('Não conforme')).toBeChecked()
  })

  it('detecta alteração feita em outra aba e não sobrescreve o rascunho', async () => {
    const user = userEvent.setup()
    renderPagina()
    const grupo = await screen.findByRole('group', {
      name: /resposta para ESCAVADEIRA-PNEUS-RODAS-DEMO/i,
    })
    localStorage.setItem(chaveRascunho, JSON.stringify({ versaoLock: 4, respostas: {} }))
    await user.click(within(grupo).getByLabelText('Conforme'))
    await user.click(screen.getAllByRole('button', { name: /salvar rascunho/i })[0])

    expect(await screen.findByText(/mudou em outra aba/)).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Conflito de versão')
    expect(JSON.parse(localStorage.getItem(chaveRascunho) ?? '{}').versaoLock).toBe(4)
    expect(
      screen.getByRole('button', { name: /descartar alterações locais e recarregar/i }),
    ).toBeInTheDocument()
  })
})
