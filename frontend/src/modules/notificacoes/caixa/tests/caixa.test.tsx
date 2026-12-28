import { act, fireEvent, render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, it, expect, vi } from 'vitest'
import { caixaAvisos } from '../../../../app/composicao/notificacoes'
import { CaixaNotificacoes } from '../presentation/CaixaNotificacoes'
import { destinoAviso, type Aviso } from '../domain/dados'
const aviso: Aviso = {
  id: 'aviso',
  inspecaoId: 'os',
  programacaoId: null,
  ncId: 'nc',
  revisaoId: 'rev',
  tipo: 'ServiceOrderCompleted',
  motivo: 'Inspeção concluída com NC',
  criticidade: 'CRITICAL',
  recebidaEm: '2026-12-27T10:00:00Z',
  ocorridaEm: '2026-12-27T09:59:00Z',
  lidaEm: null,
}
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})
it('atualiza a lista periodicamente sem sobrepor consultas e recupera falha transitória', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  vi.useFakeTimers()
  let concluir!: (pagina: {
    itens: Aviso[]
    total: number
    limite: number
    offset: number
    temProxima: boolean
  }) => void
  const pagina = { itens: [aviso], total: 1, limite: 25, offset: 0, temProxima: false }
  const listar = vi
    .spyOn(caixaAvisos, 'listar')
    .mockResolvedValueOnce(pagina)
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          concluir = resolve
        }),
    )
    .mockRejectedValueOnce(new Error('Falha transitória'))
    .mockResolvedValue({ ...pagina, total: 3 })
  vi.spyOn(caixaAvisos, 'resumo').mockResolvedValue({
    enabled: false,
    asOf: '',
    openOrders: null,
    inProgressOrders: null,
    completedOrders: null,
    ordersWithNonconformities: null,
  })
  const { unmount } = render(
    <MemoryRouter>
      <CaixaNotificacoes />
    </MemoryRouter>,
  )
  await act(async () => {})
  expect(screen.getByText('1 avisos encontrados')).toBeVisible()
  await act(async () => {
    await vi.advanceTimersByTimeAsync(20000)
  })
  expect(listar).toHaveBeenCalledTimes(2)
  expect(screen.getByText('1 avisos encontrados')).toBeVisible()
  await act(async () => {
    await vi.advanceTimersByTimeAsync(40000)
  })
  expect(listar).toHaveBeenCalledTimes(2)
  await act(async () => {
    concluir({ ...pagina, total: 2 })
  })
  expect(screen.getByText('2 avisos encontrados')).toBeVisible()
  await act(async () => {
    await vi.advanceTimersByTimeAsync(20000)
  })
  expect(screen.getByRole('alert')).toHaveTextContent('Falha transitória')
  await act(async () => {
    await vi.advanceTimersByTimeAsync(20000)
  })
  expect(screen.getByText('3 avisos encontrados')).toBeVisible()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  unmount()
  expect(listar.mock.calls.at(-1)?.[1]?.aborted).toBe(true)
  await act(async () => {
    await vi.advanceTimersByTimeAsync(40000)
  })
  expect(listar).toHaveBeenCalledTimes(4)
})
it('filtra pela URL, conserva a origem exata e marca leitura somente por ação explícita', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  const ler = vi.spyOn(caixaAvisos, 'ler').mockResolvedValue()
  const listar = vi
    .spyOn(caixaAvisos, 'listar')
    .mockResolvedValue({ itens: [aviso], total: 105, limite: 25, offset: 0, temProxima: true })
  vi.spyOn(caixaAvisos, 'resumo').mockResolvedValue({
    enabled: true,
    asOf: '2026-12-27T10:00:00Z',
    openOrders: 2,
    inProgressOrders: 1,
    completedOrders: 4,
    ordersWithNonconformities: 1,
  })
  render(
    <MemoryRouter initialEntries={['/notificacoes?leitura=nao-lidas&criticidade=CRITICAL']}>
      <CaixaNotificacoes />
    </MemoryRouter>,
  )
  expect(await screen.findByText('105 avisos encontrados')).toBeVisible()
  expect(listar).toHaveBeenCalledWith(
    expect.objectContaining({ unread: 'true', severity: 'CRITICAL', offset: '0' }),
    expect.any(AbortSignal),
  )
  expect(ler).not.toHaveBeenCalled()
  expect(screen.getByRole('link', { name: 'Abrir origem' })).toHaveAttribute(
    'href',
    '/inspecoes/os/checklist?revisaoId=rev',
  )
  expect(screen.getByRole('link', { name: 'Consultar NC' })).toHaveAttribute(
    'href',
    '/nao-conformidades/nc',
  )
  expect(
    within(screen.getByRole('region', { name: 'Resumo interno de inspeções' })).getByText('4'),
  ).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Marcar como lida' }))
  await waitFor(() => expect(ler).toHaveBeenCalledWith('aviso'))
  await userEvent.click(screen.getByRole('button', { name: 'Próxima' }))
  await waitFor(() =>
    expect(listar).toHaveBeenLastCalledWith(
      expect.objectContaining({ offset: '25', unread: 'true' }),
      expect.any(AbortSignal),
    ),
  )
})
it('falha de leitura não anuncia recebimento e mantém a consulta disponível', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  vi.spyOn(caixaAvisos, 'listar').mockRejectedValue(new Error('API indisponível'))
  vi.spyOn(caixaAvisos, 'resumo').mockResolvedValue({
    enabled: false,
    asOf: '2026-12-27T10:00:00Z',
    openOrders: null,
    inProgressOrders: null,
    completedOrders: null,
    ordersWithNonconformities: null,
  })
  render(
    <MemoryRouter>
      <CaixaNotificacoes />
    </MemoryRouter>,
  )
  expect(await screen.findByRole('alert')).toHaveTextContent('API indisponível')
  expect(screen.getByRole('button', { name: 'Atualizar caixa' })).toBeEnabled()
  expect(screen.queryByText('Nenhum aviso encontrado para este recorte.')).not.toBeInTheDocument()
})
it('usa as identidades de NC e programação sem buscar por nomes', () => {
  expect(destinoAviso({ ...aviso, tipo: 'NONCONFORMITY_ASSIGNED' })).toBe('/nao-conformidades/nc')
  expect(destinoAviso({ ...aviso, programacaoId: 'programacao' })).toBe('/programacoes/programacao')
})

it('aplica os controles de filtro em UTC de Recife e reinicia a paginação sem conservar filtros limpos', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  const listar = vi.spyOn(caixaAvisos, 'listar').mockResolvedValue({
    itens: [],
    total: 0,
    limite: 25,
    offset: 25,
    temProxima: false,
  })
  vi.spyOn(caixaAvisos, 'resumo').mockResolvedValue({
    enabled: false,
    asOf: '',
    openOrders: null,
    inProgressOrders: null,
    completedOrders: null,
    ordersWithNonconformities: null,
  })
  render(
    <MemoryRouter initialEntries={['/notificacoes?pagina=25']}>
      <CaixaNotificacoes />
    </MemoryRouter>,
  )
  await screen.findByText('0 avisos encontrados')
  await userEvent.selectOptions(screen.getByLabelText('Leitura'), 'lidas')
  await userEvent.selectOptions(screen.getByLabelText('Tipo de aviso'), 'NONCONFORMITY_ASSIGNED')
  await userEvent.selectOptions(screen.getByLabelText('Criticidade'), 'HIGH')
  fireEvent.change(screen.getByLabelText('A partir de (Recife)'), {
    target: { value: '2026-12-27T08:00' },
  })
  fireEvent.change(screen.getByLabelText('Antes de (Recife)'), {
    target: { value: '2026-12-27T12:00' },
  })
  await waitFor(() =>
    expect(listar).toHaveBeenLastCalledWith(
      {
        unread: 'false',
        type: 'NONCONFORMITY_ASSIGNED',
        severity: 'HIGH',
        from: '2026-12-27T11:00:00.000Z',
        to: '2026-12-27T15:00:00.000Z',
        offset: '0',
      },
      expect.any(AbortSignal),
    ),
  )
  await userEvent.selectOptions(screen.getByLabelText('Leitura'), 'todas')
  await userEvent.selectOptions(screen.getByLabelText('Tipo de aviso'), '')
  await userEvent.selectOptions(screen.getByLabelText('Criticidade'), '')
  fireEvent.change(screen.getByLabelText('A partir de (Recife)'), { target: { value: '' } })
  fireEvent.change(screen.getByLabelText('Antes de (Recife)'), { target: { value: '' } })
  await waitFor(() =>
    expect(listar).toHaveBeenLastCalledWith({ offset: '0' }, expect.any(AbortSignal)),
  )
})

it('descarta uma resposta antiga após mudar o filtro mesmo se o transporte ignorar cancelamento', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  let concluir!: (pagina: {
    itens: Aviso[]
    total: number
    limite: number
    offset: number
    temProxima: boolean
  }) => void
  const listar = vi
    .spyOn(caixaAvisos, 'listar')
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          concluir = resolve
        }),
    )
    .mockResolvedValue({ itens: [], total: 0, limite: 25, offset: 0, temProxima: false })
  vi.spyOn(caixaAvisos, 'resumo').mockResolvedValue({
    enabled: false,
    asOf: '',
    openOrders: null,
    inProgressOrders: null,
    completedOrders: null,
    ordersWithNonconformities: null,
  })
  render(
    <MemoryRouter>
      <CaixaNotificacoes />
    </MemoryRouter>,
  )
  await userEvent.selectOptions(screen.getByLabelText('Leitura'), 'lidas')
  expect(await screen.findByText('0 avisos encontrados')).toBeVisible()
  expect(listar.mock.calls[0][1]?.aborted).toBe(true)
  await act(async () => {
    concluir({ itens: [aviso], total: 1, limite: 25, offset: 0, temProxima: false })
  })
  expect(screen.queryByText('1 avisos encontrados')).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Abrir origem' })).not.toBeInTheDocument()
})

it('aguarda a lista pendente quando o resumo falha para não iniciar consultas sobrepostas', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  vi.useFakeTimers()
  let concluir!: (pagina: {
    itens: Aviso[]
    total: number
    limite: number
    offset: number
    temProxima: boolean
  }) => void
  const listar = vi.spyOn(caixaAvisos, 'listar').mockImplementation(
    () =>
      new Promise((resolve) => {
        concluir = resolve
      }),
  )
  vi.spyOn(caixaAvisos, 'resumo').mockRejectedValue(new Error('Resumo indisponível'))
  const { unmount } = render(
    <MemoryRouter>
      <CaixaNotificacoes />
    </MemoryRouter>,
  )
  await act(async () => {
    await vi.advanceTimersByTimeAsync(40000)
  })
  expect(listar).toHaveBeenCalledOnce()
  await act(async () => {
    concluir({ itens: [], total: 0, limite: 25, offset: 0, temProxima: false })
  })
  expect(screen.getByRole('alert')).toHaveTextContent('Resumo indisponível')
  unmount()
})
