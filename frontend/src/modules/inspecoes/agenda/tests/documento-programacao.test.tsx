import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { CardAgenda } from '../presentation/components/CardAgenda'
import { agendaCentral } from '../../../../app/composicao/agenda'
import { configurarAtorApi } from '../../../../lib/api'
import { agendaHttp } from '../infrastructure/agenda-http'
import type { Agendamento } from '../domain/dados'

afterEach(() => {
  configurarAtorApi(null)
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const atendimento: Agendamento = {
  id: 'reserva-real',
  equipamentoId: 'maquina',
  frota: 'FL-92',
  categoria: 'Trator',
  equipamento: 'Modelo',
  inspetor: 'Ana',
  frente: 'Frente A',
  checklist: 'Pré-uso',
  duracaoMinutos: 60,
  programadaPara: new Date().toISOString(),
  situacao: 'ATENDIDA',
  central: {
    versao: 2,
    responsavelId: 'ana',
    checklistVersionId: null,
    ordemId: 'ordem-real',
    pedidoCancelamento: null,
    documentoId: 'pdf-preservado',
  },
}

it('consulta o PDF preservado no atendimento com identidade HTTP', async () => {
  configurarAtorApi('tecnico-real')
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response('%PDF-1.7\nconteudo', {
          headers: { 'Content-Type': 'application/pdf' },
        }),
    ),
  )
  const documento = await agendaHttp.baixarDocumento('pdf-preservado')
  expect(new TextDecoder().decode(documento)).toContain('%PDF-1.7')
  expect(fetch).toHaveBeenCalledWith(
    expect.stringContaining('reports/pdf-preservado/file'),
    expect.anything(),
  )
  const pedido = vi.mocked(fetch).mock.calls[0][1]
  expect(new Headers(pedido?.headers).get('X-Actor-Id')).toBe('tecnico-real')
})

it('abre documento real após recebimento e limpa a URL ao sair', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  const criar = vi.fn(() => 'blob:pdf-real')
  const revogar = vi.fn()
  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL = criar
      static revokeObjectURL = revogar
    },
  )
  vi.spyOn(agendaCentral, 'listar').mockResolvedValue([atendimento])
  const baixar = vi.fn(
    async () => new Response('%PDF-1.7', { headers: { 'Content-Type': 'application/pdf' } }),
  )
  vi.stubGlobal('fetch', baixar)
  const usuario = userEvent.setup()
  const tela = render(<CardAgenda />)
  await usuario.click(await screen.findByRole('button', { name: /Detalhar agendamento de FL-92/ }))
  await usuario.click(screen.getByRole('button', { name: 'Consultar PDF do atendimento' }))
  expect(baixar).toHaveBeenCalledWith(
    expect.stringContaining('reports/pdf-preservado/file'),
    expect.objectContaining({ signal: expect.any(AbortSignal) }),
  )
  expect(await screen.findByRole('link', { name: 'Abrir PDF' })).toHaveAttribute(
    'href',
    'blob:pdf-real',
  )
  expect(screen.getByRole('link', { name: 'Salvar PDF' })).toHaveAttribute(
    'download',
    'inspecao-FL-92.pdf',
  )
  tela.unmount()
  expect(revogar).toHaveBeenCalledWith('blob:pdf-real')
})

it('mantém consulta disponível quando download falha, sem URL fictícia', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  vi.spyOn(agendaCentral, 'listar').mockResolvedValue([atendimento])
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            code: 'REPORT_NOT_FOUND',
            detail: 'PDF indisponível. Tente novamente.',
          }),
          { status: 404, headers: { 'Content-Type': 'application/json' } },
        ),
    ),
  )
  const usuario = userEvent.setup()
  render(<CardAgenda />)
  await usuario.click(await screen.findByRole('button', { name: /Detalhar agendamento de FL-92/ }))
  await usuario.click(screen.getByRole('button', { name: 'Consultar PDF do atendimento' }))
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('PDF indisponível'))
  expect(screen.queryByRole('link', { name: 'Abrir PDF' })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Consultar PDF do atendimento' })).toBeEnabled()
})
