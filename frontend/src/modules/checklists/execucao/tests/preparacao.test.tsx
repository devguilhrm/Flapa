import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { execucaoChecklistService } from '../../../../app/composicao/execucao-checklist'
import { continuidadeChecklist } from '../../../../app/composicao/execucao-checklist'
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
it('recupera a origem local quando a preparação falha depois de preservar a cópia', async () => {
  vi.mocked(execucaoChecklistService.carregar)
    .mockResolvedValueOnce(structuredClone(dados))
    .mockResolvedValueOnce({
      ...dados,
      continuidade: { local: true, pendentes: 0, versaoCentral: 3, conflito: false },
    })
  vi.spyOn(continuidadeChecklist, 'preparar').mockRejectedValue(
    new Error('Não foi possível preservar o contexto offline.'),
  )
  const user = userEvent.setup()
  pagina()
  await user.click(await screen.findByRole('button', { name: 'Preparar edição offline' }))
  await screen.findByText('Dados salvos no dispositivo')
  expect(screen.queryByText('Respostas salvas na plataforma')).not.toBeInTheDocument()
  expect(screen.getByText('Não foi possível preservar o contexto offline.')).toBeVisible()
})
it('oferece resolução explícita da fila e atualiza pendências depois de salvar localmente', async () => {
  vi.mocked(execucaoChecklistService.carregar).mockResolvedValue({
    ...dados,
    continuidade: { local: true, pendentes: 1, versaoCentral: 3, conflito: false },
  })
  vi.spyOn(execucaoChecklistService, 'salvar').mockResolvedValue({
    versaoLock: 4,
    continuidade: { local: true, pendentes: 2, versaoCentral: 3, conflito: false },
  })
  const descartar = vi
    .spyOn(continuidadeChecklist, 'descartar')
    .mockRejectedValue(new Error('Sem conexão; conteúdo preservado.'))
  const user = userEvent.setup()
  pagina()
  await screen.findByRole('region', { name: 'Continuidade da execução' })
  await user.click(screen.getAllByRole('button', { name: 'Salvar rascunho' })[0])
  await screen.findByText(/2 operações pendentes/)
  await user.click(screen.getByRole('button', { name: 'Resolver fila local' }))
  expect(descartar).not.toHaveBeenCalled()
  const confirmar = screen.getByRole('button', { name: 'Confirmar descarte e usar servidor' })
  expect(confirmar).toBeDisabled()
  await user.click(screen.getByRole('checkbox', { name: /Entendo que a fila/ }))
  await user.click(confirmar)
  expect(descartar).toHaveBeenCalledWith('os', true)
  await screen.findByText('Sem conexão; conteúdo preservado.')
  expect(screen.getByText(/2 operações pendentes/)).toBeVisible()
})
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
it('corrige a leitura rejeitada sem perder a preparação e envia um novo comando', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({ code: 'MEASUREMENT_REGRESSION', detail: 'Corrija a leitura.' }),
        { status: 422 },
      ),
    )
    .mockResolvedValueOnce(new Response(JSON.stringify({ version: 4 })))
  vi.stubGlobal('fetch', fetch)
  const user = userEvent.setup()
  pagina()
  const form = within(await screen.findByRole('form', { name: 'Preparação da inspeção' }))
  await user.type(form.getByLabelText('Local'), 'Pátio da frente')
  const leitura = form.getByLabelText('Horímetro (h)')
  await user.type(leitura, '99')
  fireEvent.change(form.getByLabelText('Instante da leitura'), {
    target: { value: '2026-12-16T10:00' },
  })
  await user.click(form.getByRole('button', { name: 'Salvar preparação' }))
  expect(await form.findByRole('alert')).toHaveTextContent('Corrija a leitura.')
  expect(leitura).toBeEnabled()
  expect(leitura).toHaveValue('99')
  expect(form.getByLabelText('Local')).toHaveValue('Pátio da frente')
  await user.clear(leitura)
  await user.type(leitura, '105')
  await user.click(form.getByRole('button', { name: 'Salvar preparação' }))
  expect(await form.findByText('Preparação salva na plataforma.')).toBeInTheDocument()
  const [anterior, corrigido] = fetch.mock.calls.map(([, init]) => JSON.parse(String(init.body)))
  expect(corrigido.id).not.toBe(anterior.id)
  expect(corrigido).toMatchObject({
    expectedVersion: 3,
    location: 'Pátio da frente',
    hourMeter: '105',
  })
})

it('envia a decisão com motivo do gestor e recupera o texto salvo', async () => {
  vi.spyOn(execucaoChecklistService, 'carregar').mockResolvedValue({
    ...structuredClone(dados),
    preparacao: {
      local: 'Pátio',
      operador: '',
      observacao: '',
      horimetro: '100.25',
      quilometragem: '',
      observadaEm: '2026-12-16T13:00:00Z',
      motivoCorrecao: 'Conferência anterior',
    },
  })
  const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ version: 4 })))
  vi.stubGlobal('fetch', fetch)
  const user = userEvent.setup()
  pagina()
  const form = within(await screen.findByRole('form', { name: 'Preparação da inspeção' }))
  const motivo = form.getByLabelText('Motivo da correção de leitura selada')
  expect(motivo).toHaveValue('Conferência anterior')
  await user.clear(motivo)
  await user.type(motivo, 'Valor conferido no equipamento')
  await user.click(form.getByRole('button', { name: 'Salvar preparação' }))
  await form.findByText('Preparação salva na plataforma.')
  expect(JSON.parse(String(fetch.mock.calls[0][1].body)).correctionReason).toBe(
    'Valor conferido no equipamento',
  )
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

it('oferece preparação offline explícita da mesma execução central', async () => {
  pagina()
  expect(await screen.findByRole('button', { name: 'Preparar edição offline' })).toBeEnabled()
  expect(screen.queryByRole('button', { name: 'Criar inspeção local' })).not.toBeInTheDocument()
})

it('permite registrar o contexto da preparação na revisão offline preparada', async () => {
  vi.mocked(execucaoChecklistService.carregar).mockResolvedValueOnce({
    ...dados,
    continuidade: { local: true, pendentes: 0, versaoCentral: 3, conflito: false },
  })
  pagina()
  const form = await screen.findByRole('form', { name: 'Preparação da inspeção' })
  expect(within(form).getByLabelText('Local')).toBeEnabled()
  expect(screen.getByRole('button', { name: 'Revisar e concluir inspeção' })).toBeDisabled()
})
