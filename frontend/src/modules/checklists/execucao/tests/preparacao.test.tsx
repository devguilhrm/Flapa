import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { execucaoChecklistService } from '../../../../app/composicao/execucao-checklist'
import type { DadosExecucaoChecklist } from '../domain/dados'
import { PaginaChecklistInspecao } from '../presentation/pages/ChecklistInspecaoPagina'

const dados: DadosExecucaoChecklist = {
  inspecao: { id: 'os', codigo: 'OS', equipamento: 'FL-1', categoria: 'Trator', inspetor: 'Ana' },
  revisao: { id: 'revisao', numero: 1, status: 'RASCUNHO', versaoLock: 3, podeEditar: true },
  checklist: { id: 'modelo', nome: 'Pré-uso', tipo: '', versao: 1, grupos: [] },
  respostas: {},
  pendencias: {},
}
beforeEach(() => {
  localStorage.clear()
  vi.spyOn(execucaoChecklistService, 'carregar').mockResolvedValue(structuredClone(dados))
})
afterEach(() => {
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
it('salva local, operador e leituras e só libera conclusão após ACK', async () => {
  let confirmar!: (value: Response) => void
  const fetch = vi.fn(
    (_url: string, _init: RequestInit) =>
      new Promise<Response>((resolve) => {
        confirmar = resolve
      }),
  )
  vi.stubGlobal('fetch', fetch)
  const user = userEvent.setup()
  pagina()
  const form = await screen.findByRole('form', { name: 'Preparação da inspeção' })
  await user.type(within(form).getByLabelText('Local'), 'Pátio')
  await user.type(within(form).getByLabelText('Operador'), 'João')
  await user.type(within(form).getByLabelText('Horímetro (h)'), '100.25')
  await user.type(within(form).getByLabelText('Hodômetro (km)'), '1250')
  fireEvent.change(within(form).getByLabelText('Instante da leitura'), {
    target: { value: '2026-12-13T10:00' },
  })
  expect(screen.getByRole('button', { name: 'Revisar e concluir inspeção' })).toBeDisabled()
  await user.click(within(form).getByRole('button', { name: 'Salvar preparação' }))
  const [url, init] = fetch.mock.calls[0]
  expect(url).toBe('/api/v1/service-orders/revisions/revisao/preparation')
  expect(JSON.parse(String(init.body))).toMatchObject({
    expectedVersion: 3,
    location: 'Pátio',
    operator: 'João',
    hourMeter: '100.25',
    odometer: '1250',
    observedAt: '2026-12-13T13:00:00.000Z',
  })
  expect(within(form).getByRole('button', { name: /Salvando preparação/ })).toBeDisabled()
  confirmar(new Response(JSON.stringify({ version: 4 })))
  await waitFor(() =>
    expect(within(form).getByText('Preparação salva na plataforma.')).toBeInTheDocument(),
  )
  expect(screen.getByRole('button', { name: 'Revisar e concluir inspeção' })).toBeEnabled()
})
it('preserva campos e comando no retry após perda de resposta', async () => {
  const fetch = vi
    .fn()
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValueOnce(new Response(JSON.stringify({ version: 4 })))
  vi.stubGlobal('fetch', fetch)
  const user = userEvent.setup()
  pagina()
  const form = await screen.findByRole('form', { name: 'Preparação da inspeção' })
  await user.type(within(form).getByLabelText('Local'), 'Oficina')
  await user.click(within(form).getByRole('button', { name: 'Salvar preparação' }))
  await within(form).findByRole('alert')
  expect(within(form).getByLabelText('Local')).toHaveValue('Oficina')
  await user.click(within(form).getByRole('button', { name: 'Reenviar preparação' }))
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2))
  expect(fetch.mock.calls[0][1].body).toBe(fetch.mock.calls[1][1].body)
})
it('mantém edição e oferece recarga explícita diante de conflito', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ code: 'VERSION_CONFLICT', detail: 'Revisão alterada.' }), {
        status: 409,
      }),
    ),
  )
  const user = userEvent.setup()
  pagina()
  const form = await screen.findByRole('form', { name: 'Preparação da inspeção' })
  await user.type(within(form).getByLabelText('Operador'), 'Preservar')
  await user.click(within(form).getByRole('button', { name: 'Salvar preparação' }))
  await within(form).findByRole('alert')
  expect(within(form).getByLabelText('Operador')).toHaveValue('Preservar')
  expect(
    within(form).getByRole('button', { name: 'Descartar preparação local e recarregar' }),
  ).toBeEnabled()
})
