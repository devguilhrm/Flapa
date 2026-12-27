import { render, screen, within, waitFor } from '@testing-library/react'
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
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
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
