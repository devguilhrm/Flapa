import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { execucaoChecklistService } from '../../../../app/composicao/execucao-checklist'
import type { DadosExecucaoChecklist } from '../domain/dados'
import { PaginaChecklistInspecao } from '../presentation/pages/ChecklistInspecaoPagina'
const selada: DadosExecucaoChecklist = {
  inspecao: { id: 'os', codigo: 'OS', equipamento: 'FL-1', categoria: 'Trator', inspetor: 'Ana' },
  revisao: { id: 'origem', numero: 1, status: 'SELADA', versaoLock: 4, podeEditar: false },
  checklist: { id: 'modelo', nome: 'Rotina', tipo: '', versao: 1, grupos: [] },
  respostas: {},
  pendencias: {},
}
beforeEach(() => {
  localStorage.clear()
  vi.spyOn(execucaoChecklistService, 'carregar').mockResolvedValue(structuredClone(selada))
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
function pagina() {
  return render(
    <MemoryRouter>
      <PaginaChecklistInspecao inspecaoId="os" central />
    </MemoryRouter>,
  )
}
it('exige motivo e cancelar não cria revisão', async () => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  const user = userEvent.setup()
  pagina()
  await user.click(await screen.findByRole('button', { name: 'Retificar revisão' }))
  const form = screen.getByRole('form', { name: 'Retificação da revisão' })
  expect(within(form).getByLabelText('Motivo da retificação')).toHaveFocus()
  expect(within(form).getByRole('button', { name: 'Criar retificação' })).toBeDisabled()
  await user.type(within(form).getByLabelText('Motivo da retificação'), 'Corrigir identificação')
  await user.click(within(form).getByRole('button', { name: 'Cancelar retificação' }))
  expect(screen.getByRole('button', { name: 'Retificar revisão' })).toHaveFocus()
  expect(fetch).not.toHaveBeenCalled()
})
it('reenvia origem, UUID e motivo após perder resposta e abre a nova revisão', async () => {
  vi.mocked(execucaoChecklistService.carregar)
    .mockResolvedValueOnce(structuredClone(selada))
    .mockResolvedValue({
      ...selada,
      revisao: { id: 'nova', numero: 2, status: 'RASCUNHO', versaoLock: 1, podeEditar: true },
    })
  const fetch = vi
    .fn()
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'nova', version: 1 })))
  vi.stubGlobal('fetch', fetch)
  const user = userEvent.setup()
  pagina()
  await user.click(await screen.findByRole('button', { name: 'Retificar revisão' }))
  const form = screen.getByRole('form', { name: 'Retificação da revisão' })
  await user.type(within(form).getByLabelText('Motivo da retificação'), 'Corrigir identificação')
  await user.click(within(form).getByRole('button', { name: 'Criar retificação' }))
  await within(form).findByRole('alert')
  expect(within(form).getByLabelText('Motivo da retificação')).toHaveValue('Corrigir identificação')
  expect(within(form).getByLabelText('Motivo da retificação')).toBeDisabled()
  await user.click(within(form).getByRole('button', { name: 'Reenviar retificação' }))
  await screen.findByText(/REVISÃO 2/)
  expect(fetch.mock.calls[0][0]).toBe('/api/v1/service-orders/revisions/origem/rectifications')
  expect(fetch.mock.calls[0][1].body).toBe(fetch.mock.calls[1][1].body)
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({
    id: expect.any(String),
    reason: 'Corrigir identificação',
  })
  expect(screen.queryByText(/Esta revisão está somente para consulta/)).not.toBeInTheDocument()
})
it('preserva motivo no conflito e não recarrega implicitamente', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValue(
      new Response(
        JSON.stringify({ code: 'REVISION_CONFLICT', detail: 'Outra revisão já existe.' }),
        { status: 409 },
      ),
    )
  vi.stubGlobal('fetch', fetch)
  const user = userEvent.setup()
  pagina()
  await user.click(await screen.findByRole('button', { name: 'Retificar revisão' }))
  const form = screen.getByRole('form', { name: 'Retificação da revisão' })
  await user.type(within(form).getByLabelText('Motivo da retificação'), 'Preservar motivo')
  await user.click(within(form).getByRole('button', { name: 'Criar retificação' }))
  await within(form).findByRole('alert')
  expect(execucaoChecklistService.carregar).toHaveBeenCalledTimes(1)
  await user.click(
    within(form).getByRole('button', { name: 'Descartar motivo e recarregar revisão' }),
  )
  await waitFor(() => expect(execucaoChecklistService.carregar).toHaveBeenCalledTimes(2))
})

it('consulta o PDF de uma revisão específica e oferece o arquivo preservado', async () => {
  const revogar = vi.fn()
  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL = vi.fn(() => 'blob:historico')
      static revokeObjectURL = revogar
    },
  )
  vi.mocked(execucaoChecklistService.carregar).mockResolvedValue({
    ...selada,
    revisoes: [{ id: 'origem', numero: 1, status: 'SELADA', origemId: null, motivo: null }],
  })
  const fetch = vi.fn(async (url: string) => {
    if (url.endsWith('/reports/revisions/origem'))
      return new Response(JSON.stringify({ id: 'pdf-original', hash: 'hash' }))
    if (url.endsWith('/reports/pdf-original/file'))
      return new Response('%PDF-1.7\nOriginal', { headers: { 'Content-Type': 'application/pdf' } })
    throw new Error(`Rota inesperada: ${url}`)
  })
  vi.stubGlobal('fetch', fetch)
  const user = userEvent.setup()
  const tela = pagina()
  await user.click(
    await screen.findByRole('button', { name: 'Consultar ou emitir PDF da revisão 1' }),
  )
  expect(await screen.findByRole('link', { name: 'Salvar PDF da revisão 1' })).toHaveAttribute(
    'href',
    'blob:historico',
  )
  expect(screen.getByRole('link', { name: 'Consultar revisão 1' })).toHaveAttribute(
    'href',
    '/inspecoes/os/checklist?revisaoId=origem',
  )
  tela.unmount()
  expect(revogar).toHaveBeenCalledWith('blob:historico')
})
