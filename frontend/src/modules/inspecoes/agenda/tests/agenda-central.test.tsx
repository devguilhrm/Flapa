import { fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { sessaoOperacional } from '../../../../app/composicao/sessao'
import { useAtribuicoesHoje } from '../presentation/hooks/useAtribuicoesHoje'
import { agendaCentral } from '../../../../app/composicao/agenda'
import { InspecoesTecnicoPagina } from '../presentation/pages/InspecoesTecnicoPagina'
import type { Agendamento } from '../domain/dados'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

it('abre a programação exata e solicita cancelamento sem anunciar cancelamento concluído', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  vi.spyOn(sessaoOperacional, 'atual').mockReturnValue({
    id: 'tecnico-id',
    nome: 'Técnico real',
    perfil: 'tecnico',
    email: '',
    frenteId: 'frente-id',
  })
  let registro: Agendamento = {
    id: 'reserva-id',
    equipamentoId: 'equipamento-id',
    frota: 'FL-REAL',
    equipamento: 'Escavadeira real',
    categoria: 'Escavadeira',
    inspetor: 'Técnico real',
    frente: 'Frente real',
    checklist: 'Pré-uso',
    duracaoMinutos: 30,
    programadaPara: new Date().toISOString(),
    situacao: 'PENDENTE',
    central: {
      versao: 2,
      responsavelId: 'tecnico-id',
      checklistVersionId: 'versao-id',
      ordemId: null,
      pedidoCancelamento: null,
    },
  }
  vi.spyOn(agendaCentral, 'pessoal').mockImplementation(async () => [registro])
  const solicitar = vi
    .spyOn(agendaCentral, 'solicitarCancelamento')
    .mockImplementation(async (item, id, motivo) => {
      registro = {
        ...item,
        central: {
          ...registro.central!,
          versao: 3,
          pedidoCancelamento: { id, state: 'PENDING', reason: motivo, decisionReason: null },
        },
      }
      return registro
    })
  render(
    <MemoryRouter>
      <InspecoesTecnicoPagina nomeUsuario="Técnico real" />
    </MemoryRouter>,
  )
  const link = await screen.findByRole('link', { name: /Abrir inspeção de campo/ })
  expect(link).toHaveAttribute(
    'href',
    '/inspecao-campo?programacaoId=reserva-id&equipamentoId=equipamento-id',
  )
  const usuario = userEvent.setup()
  await usuario.click(screen.getByRole('button', { name: 'Solicitar cancelamento' }))
  await usuario.type(screen.getByLabelText('Motivo do cancelamento'), 'Deslocamento indisponível')
  await usuario.click(screen.getByRole('button', { name: 'Enviar solicitação' }))
  await waitFor(() =>
    expect(solicitar).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'reserva-id' }),
      expect.any(String),
      'Deslocamento indisponível',
    ),
  )
  expect(
    await screen.findByText(
      'Cancelamento solicitado. A programação continua reservada até a decisão do gestor.',
    ),
  ).toBeInTheDocument()

  const pedidoAnterior = solicitar.mock.calls[0][1]
  registro = {
    ...registro,
    central: {
      ...registro.central!,
      versao: 4,
      pedidoCancelamento: {
        id: pedidoAnterior,
        state: 'REJECTED',
        reason: 'Deslocamento indisponível',
        decisionReason: 'Transporte providenciado',
      },
    },
  }
  fireEvent(document, new Event('visibilitychange'))
  await screen.findByText('Solicitação anterior recusada: Transporte providenciado')
  await usuario.click(screen.getByRole('button', { name: 'Solicitar cancelamento' }))
  await usuario.clear(screen.getByLabelText('Motivo do cancelamento'))
  await usuario.type(screen.getByLabelText('Motivo do cancelamento'), 'Equipamento indisponível')
  await usuario.click(screen.getByRole('button', { name: 'Enviar solicitação' }))
  await waitFor(() => expect(solicitar).toHaveBeenCalledTimes(2))
  expect(solicitar.mock.calls[1][1]).not.toBe(pedidoAnterior)
})
it('consulta a programação pessoal central por UUID e não pelo nome apresentado', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  vi.spyOn(sessaoOperacional, 'atual').mockReturnValue({
    id: 'tecnico-id',
    nome: 'Nome atual',
    perfil: 'tecnico',
    email: '',
    frenteId: 'frente-id',
  })
  const inicio = new Date().toISOString()
  const transporte = vi.fn(
    async (_url: string) =>
      new Response(
        JSON.stringify([
          {
            id: 'reserva-id',
            equipmentId: 'equipamento-id',
            responsibleId: 'tecnico-id',
            workFrontId: 'frente-id',
            startsAt: inicio,
            endsAt: new Date(Date.now() + 1800000).toISOString(),
            status: 'RESERVED',
            version: 2,
            orderId: null,
            cancellationReason: null,
            cancellationRequest: null,
            context: {
              fleetNumber: 'FL-REAL',
              equipmentName: 'Escavadeira real',
              categoryName: 'Escavadeira',
              responsibleName: 'Nome no cadastro',
              workFrontName: 'Frente real',
              checklistVersionId: 'versao-real',
              checklistName: 'Pré-uso',
              operator: 'Operador',
            },
          },
        ]),
      ),
  )
  vi.stubGlobal('fetch', transporte)
  const { result } = renderHook(() => useAtribuicoesHoje('Nome antigo'))
  await waitFor(() =>
    expect(
      result.current.estado.tipo === 'pronto' &&
        result.current.estado.registros.map((item) => item.id),
    ).toEqual(['reserva-id']),
  )
  expect(transporte.mock.calls[0][0]).toContain('responsibleId=tecnico-id')
  expect(transporte.mock.calls[0][0]).toContain('workFrontId=frente-id')
})

it('consulta outra data na agenda pessoal usando os limites de Recife e o UUID do técnico', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  vi.spyOn(sessaoOperacional, 'atual').mockReturnValue({
    id: 'tecnico-id',
    nome: 'Técnico',
    perfil: 'tecnico',
    email: '',
    frenteId: 'frente-id',
  })
  const transporte = vi.fn(async (_url: string) => new Response('[]'))
  vi.stubGlobal('fetch', transporte)
  render(
    <MemoryRouter>
      <InspecoesTecnicoPagina nomeUsuario="Técnico" />
    </MemoryRouter>,
  )
  await screen.findByText('Nenhuma inspeção atribuída para hoje.')
  await userEvent.setup().selectOptions(screen.getByLabelText('Período da agenda pessoal'), 'data')
  fireEvent.change(screen.getByLabelText('Data da agenda pessoal'), {
    target: { value: '2026-12-20' },
  })
  await waitFor(() => {
    const ultima = new URL(transporte.mock.calls.at(-1)![0], 'http://localhost')
    expect(ultima.searchParams.get('responsibleId')).toBe('tecnico-id')
    expect(ultima.searchParams.get('from')).toBe('2026-12-20T03:00:00.000Z')
    expect(ultima.searchParams.get('to')).toBe('2026-12-21T03:00:00.000Z')
  })
})

it('o técnico descobre a correção atribuída e abre a NC exata pela agenda', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  vi.spyOn(sessaoOperacional, 'atual').mockReturnValue({
    id: 'executor-id',
    nome: 'Técnico real',
    perfil: 'tecnico',
    email: '',
    frenteId: 'frente-id',
  })
  vi.spyOn(agendaCentral, 'pessoal').mockResolvedValue([])
  const transporte = vi.fn(
    async (_url: string) =>
      new Response(
        JSON.stringify([
          {
            id: 'nc-atribuida',
            descricao: 'Vazamento',
            criticidade: 'HIGH',
            situacao: 'ASSIGNED',
            versao: 2,
            responsavel_id: 'executor-id',
            prazo_conclusao_em: null,
            cycleId: null,
            orderId: 'os',
            equipmentId: 'equipamento',
            fleetNumber: 'FL-CORRECAO',
            equipmentName: 'Trator',
            itemDescription: 'Freio',
            componentName: 'Vedação',
            defectTypeName: 'Vazamento',
            responsibleName: 'Técnico real',
            actionDescription: null,
            executorId: null,
          },
        ]),
        {
          headers: {
            'X-Total-Count': '1',
            'X-Limit': '100',
            'X-Offset': '0',
            'X-Has-Next': 'false',
          },
        },
      ),
  )
  vi.stubGlobal('fetch', transporte)
  render(
    <MemoryRouter>
      <InspecoesTecnicoPagina nomeUsuario="Técnico real" />
    </MemoryRouter>,
  )
  expect(await screen.findByRole('link', { name: /Corrigir FL-CORRECAO/ })).toHaveAttribute(
    'href',
    '/nao-conformidades/nc-atribuida',
  )
  const chamada = transporte.mock.calls.find(([url]) => url.includes('nonconformities?'))
  expect(new URL(chamada![0], 'http://localhost').searchParams.get('responsibleId')).toBe(
    'executor-id',
  )
})
