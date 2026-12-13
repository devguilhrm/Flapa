import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { agendaCentral } from '../../../../app/composicao/agenda'
import { ErroApi } from '../../../../lib/erro-api'
import { CardAgenda } from '../presentation/components/CardAgenda'
import type { Agendamento } from '../domain/dados'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

it('permite ao gestor recusar o pedido e mantém a programação reservada', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  const pedido = { id: 'pedido', state: 'PENDING', reason: 'Sem transporte', decisionReason: null }
  const registro: Agendamento = {
    id: 'reserva',
    frota: 'FL-48',
    categoria: 'Trator',
    equipamento: 'Modelo',
    inspetor: 'Ana',
    frente: 'Frente A',
    checklist: 'Pré-uso',
    duracaoMinutos: 60,
    programadaPara: new Date().toISOString(),
    situacao: 'PENDENTE',
    central: {
      versao: 2,
      responsavelId: 'ana',
      checklistVersionId: null,
      ordemId: null,
      pedidoCancelamento: pedido,
    },
  }
  vi.spyOn(agendaCentral, 'listar').mockResolvedValue([registro])
  const decidir = vi.spyOn(agendaCentral, 'decidirCancelamento').mockResolvedValue({
    ...registro,
    central: {
      ...registro.central!,
      versao: 3,
      pedidoCancelamento: { ...pedido, state: 'REJECTED', decisionReason: 'Transporte disponível' },
    },
  })
  const usuario = userEvent.setup()
  render(<CardAgenda />)
  await usuario.click(await screen.findByRole('button', { name: /Detalhar agendamento de FL-48/ }))
  expect(screen.getByText('Sem transporte')).toBeVisible()
  await usuario.type(screen.getByLabelText('Motivo da decisão'), 'Transporte disponível')
  await usuario.click(screen.getByRole('button', { name: 'Recusar pedido' }))
  await waitFor(() =>
    expect(decidir).toHaveBeenCalledWith(registro, false, 'Transporte disponível'),
  )
  expect(await screen.findByText('Pedido recusado. Transporte disponível')).toBeVisible()
  expect(
    screen.getByRole('button', { name: /Detalhar agendamento de FL-48.*Prevista/ }),
  ).toBeVisible()
})

it('mostra somente a agenda central e mantém o registro quando o cancelamento conflita', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  let registro: Agendamento = {
    id: 'reserva-central',
    equipamentoId: 'equipamento-central',
    frota: 'FL-REAL',
    categoria: 'Escavadeira',
    equipamento: 'Modelo real',
    inspetor: 'Técnico real',
    frente: 'Frente real',
    checklist: 'Pré-uso',
    programadaPara: new Date().toISOString(),
    duracaoMinutos: 30,
    situacao: 'PENDENTE',
    central: {
      versao: 2,
      responsavelId: 'tecnico-id',
      checklistVersionId: 'versao-id',
      ordemId: null,
      pedidoCancelamento: null,
    },
  }
  vi.spyOn(agendaCentral, 'listar').mockImplementation(async () => [registro])
  const cancelar = vi
    .spyOn(agendaCentral, 'cancelar')
    .mockRejectedValueOnce(
      new ErroApi(
        409,
        'A programação foi alterada. Consulte a versão central.',
        'VERSION_CONFLICT',
      ),
    )
    .mockImplementation(async (item) => {
      registro = { ...item, situacao: 'CANCELADA' }
      return registro
    })
  let confirmarReversao!: (item: Agendamento) => void
  const restaurar = vi.spyOn(agendaCentral, 'restaurar').mockImplementation(
    () =>
      new Promise((resolve) => {
        confirmarReversao = resolve
      }),
  )
  render(<CardAgenda />)
  await screen.findByRole('button', { name: /Detalhar agendamento de FL-REAL/ })
  expect(screen.queryByText('EXC-200')).not.toBeInTheDocument()

  const usuario = userEvent.setup()
  await usuario.click(screen.getByRole('button', { name: 'Cancelar inspeção de FL-REAL' }))
  await usuario.type(
    screen.getByLabelText('Motivo do cancelamento da programação'),
    'Equipamento indisponível',
  )
  await usuario.click(screen.getByRole('button', { name: 'Confirmar cancelamento' }))
  await waitFor(() =>
    expect(cancelar).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'reserva-central' }),
      'Equipamento indisponível',
    ),
  )
  expect(await screen.findByRole('alert')).toHaveTextContent('A programação foi alterada')
  expect(screen.getByLabelText('Motivo do cancelamento da programação')).toHaveValue(
    'Equipamento indisponível',
  )
  expect(
    screen.getByRole('button', { name: /Detalhar agendamento de FL-REAL/ }),
  ).toBeInTheDocument()

  await usuario.click(screen.getByRole('button', { name: 'Confirmar cancelamento' }))
  expect(await screen.findByText('Cancelamento confirmado no servidor.')).toBeInTheDocument()
  expect(
    screen.getByRole('button', { name: /Detalhar agendamento de FL-REAL.*Cancelada/ }),
  ).toBeInTheDocument()

  await usuario.click(screen.getByRole('button', { name: 'Desfazer' }))
  expect(restaurar).toHaveBeenCalledWith(
    expect.objectContaining({ id: 'reserva-central', situacao: 'CANCELADA' }),
    'Reversão do cancelamento pelo gestor.',
  )
  expect(
    screen.getByRole('button', { name: /Detalhar agendamento de FL-REAL.*Cancelada/ }),
  ).toBeInTheDocument()
  await act(async () => confirmarReversao({ ...registro, situacao: 'PENDENTE' }))
  expect(
    screen.getByRole('button', { name: /Detalhar agendamento de FL-REAL.*Prevista/ }),
  ).toBeInTheDocument()
})
