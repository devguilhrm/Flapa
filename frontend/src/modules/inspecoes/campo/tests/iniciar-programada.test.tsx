import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { agendaCentral } from '../../../../app/composicao/agenda'
import { execucaoChecklistService } from '../../../../app/composicao/execucao-checklist'
import { PaginaInspecaoCampo } from '../presentation/pages/PaginaInspecaoCampo'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

it('abre a programação da URL, inicia no servidor e carrega o checklist da OS recebida', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  vi.spyOn(agendaCentral, 'obter').mockResolvedValue({
    id: 'reserva-real',
    equipamentoId: 'equipamento-real',
    frota: 'FL-REAL',
    equipamento: 'Modelo real',
    categoria: 'Trator',
    frente: 'Frente real',
    inspetor: 'Ana real',
    checklist: 'Checklist da programação',
    duracaoMinutos: 30,
    programadaPara: new Date().toISOString(),
    situacao: 'PENDENTE',
    central: {
      versao: 3,
      responsavelId: 'ana',
      checklistVersionId: 'versao-real',
      ordemId: null,
      pedidoCancelamento: null,
    },
  })
  const carregar = vi.spyOn(execucaoChecklistService, 'carregar').mockResolvedValue({
    inspecao: {
      id: 'os-real',
      codigo: 'OS-REAL',
      equipamento: 'FL-REAL',
      categoria: 'Trator',
      inspetor: 'Ana real',
    },
    revisao: { id: 'revisao-real', numero: 1, status: 'RASCUNHO', versaoLock: 1, podeEditar: true },
    checklist: {
      id: 'versao-real',
      nome: 'Checklist recebido da revisão',
      tipo: 'Pré-uso',
      versao: 1,
      grupos: [],
    },
    respostas: {},
    pendencias: {},
  })
  const transporte = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith('/execution')) return new Response(null, { status: 204 })
    if (url.endsWith('/start') && init?.method === 'POST')
      return new Response(
        JSON.stringify({
          orderId: 'os-real',
          revisionId: 'revisao-real',
          checklistVersionId: 'versao-real',
          actorId: 'ana',
          baseVersion: 3,
        }),
      )
    throw new Error(`Rota inesperada: ${url}`)
  })
  vi.stubGlobal('fetch', transporte)
  render(
    <MemoryRouter initialEntries={['/inspecao-campo?programacaoId=reserva-real']}>
      <PaginaInspecaoCampo />
    </MemoryRouter>,
  )
  expect(await screen.findByText('FL-REAL')).toBeInTheDocument()
  const usuario = userEvent.setup()
  await usuario.click(screen.getByRole('button', { name: 'Iniciar inspeção' }))
  await waitFor(() => expect(carregar).toHaveBeenCalledWith('os-real', false))
  expect(
    await screen.findByRole('heading', { name: 'Checklist recebido da revisão' }),
  ).toBeInTheDocument()
  expect(transporte).toHaveBeenCalledWith(
    expect.stringContaining('schedule/reserva-real/start'),
    expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ expectedVersion: 3, checklistVersionId: 'versao-real' }),
    }),
  )
})
