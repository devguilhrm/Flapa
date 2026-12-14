import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { consultarPendenciasCampo as pendenciasCampo } from '../../../../app/composicao/campo'
import { estadoInicialCampo } from '../infrastructure/exemplos'
import { chaveInspecaoCampo } from '../infrastructure/repositorio-local'
import { PaginaInspecaoCampo } from '../presentation/pages/PaginaInspecaoCampo'

function renderizar() {
  return render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <PaginaInspecaoCampo />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.stubEnv('VITE_DATA_MODE', 'demo')
  localStorage.clear()
  Object.defineProperty(window, 'scrollTo', { value: vi.fn(), configurable: true })
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('Inspeção de campo demonstrativa', () => {
  it('informa quando o navegador recusa a gravação local', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Armazenamento indisponível')
    })
    renderizar()
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /não foi possível salvar a inspeção/i,
    )
  })
  it('impede iniciar com equipamento sem modelo local', async () => {
    const usuario = userEvent.setup()
    renderizar()
    await usuario.click(
      screen.getByRole('button', { name: /CT-018.*modelo não disponível offline/i }),
    )
    expect(screen.getByRole('button', { name: 'Selecionar CT-018' })).toBeDisabled()
  })

  it('fecha a orientação de QR Code com Escape e devolve o foco à ação', async () => {
    const usuario = userEvent.setup()
    renderizar()
    const abrir = screen.getByRole('button', { name: 'Ler QR Code' })
    await usuario.click(abrir)
    const dialogo = screen.getByRole('dialog', { name: 'Leitura de QR Code' })
    expect(within(dialogo).getByRole('button', { name: 'Buscar equipamento' })).toHaveFocus()
    await usuario.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(abrir).toHaveFocus()
  })

  it('percorre o fluxo, confirma e restaura a conclusão local', async () => {
    const usuario = userEvent.setup()
    const pagina = renderizar()
    await usuario.click(screen.getByRole('button', { name: 'Selecionar EQ-042' }))
    expect(screen.getByRole('heading', { name: 'Preparar inspeção' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Iniciar inspeção' }))
    expect(screen.getByRole('heading', { name: 'Preencher checklist' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Revisar inspeção' }))
    expect(screen.getByText('10', { selector: '.campo-totais strong' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Confirmar inspeção' })).toBeDisabled()
    await usuario.click(screen.getByRole('checkbox', { name: /revisei e confirmo/i }))
    await usuario.click(screen.getByRole('button', { name: 'Confirmar inspeção' }))
    expect(screen.getByRole('heading', { name: 'Inspeção salva' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Etapas da inspeção' })).not.toBeInTheDocument()
    expect(screen.queryByText('INSPEÇÃO DE CAMPO')).not.toBeInTheDocument()
    expect(
      screen.queryByText('A conclusão não autoriza a operação do equipamento.'),
    ).not.toBeInTheDocument()
    expect(screen.getByText('Aguardando envio')).toBeInTheDocument()
    expect(localStorage.getItem(chaveInspecaoCampo)).toContain('conclusao')
    pagina.unmount()
    renderizar()
    expect(screen.getByRole('heading', { name: 'Inspeção salva' })).toBeInTheDocument()
  })

  it('bloqueia confirmação quando há ocorrência sem descrição', async () => {
    const usuario = userEvent.setup()
    const estado = estadoInicialCampo()
    estado.etapa = 'revisao'
    estado.respostas[1] = 'nao-conforme'
    localStorage.setItem(chaveInspecaoCampo, JSON.stringify(estado))
    renderizar()
    expect(pendenciasCampo(estado)).toContain('01 Cinto de segurança: descreva a ocorrência')
    expect(within(screen.getByRole('main')).getByText(/descreva a ocorrência/i)).toBeInTheDocument()
    await usuario.click(screen.getByRole('checkbox', { name: /revisei e confirmo/i }))
    expect(screen.getByRole('button', { name: 'Confirmar inspeção' })).toBeDisabled()
  })

  it('permite descartar ou salvar uma edição de ocorrência', async () => {
    const usuario = userEvent.setup()
    renderizar()
    await usuario.click(screen.getByRole('button', { name: 'Selecionar EQ-042' }))
    await usuario.click(screen.getByRole('button', { name: 'Iniciar inspeção' }))
    await usuario.click(screen.getByRole('button', { name: 'Editar ocorrência' }))
    const descricao = screen.getByRole('textbox', { name: /descreva o problema/i })
    await usuario.clear(descricao)
    await usuario.type(descricao, 'Problema alterado')
    await usuario.click(screen.getByRole('button', { name: 'Voltar sem alterar' }))
    expect(
      screen.getByText('O alarme de ré não emitiu som durante a verificação.'),
    ).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Editar ocorrência' }))
    await usuario.clear(screen.getByRole('textbox', { name: /descreva o problema/i }))
    await usuario.type(
      screen.getByRole('textbox', { name: /descreva o problema/i }),
      'Problema alterado',
    )
    await usuario.click(screen.getByRole('button', { name: 'Salvar ocorrência' }))
    expect(screen.getByText('Problema alterado')).toBeInTheDocument()
    expect(localStorage.getItem(chaveInspecaoCampo)).toContain('Problema alterado')
  })
})
