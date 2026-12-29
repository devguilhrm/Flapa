import { act, render, renderHook, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createElement, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { sessaoOperacional } from '../../../../app/composicao/sessao'
import { useInspecoes } from '../presentation/hooks/useInspecoes'
import { RegistrosInspecoes } from '../presentation/components/RegistrosInspecoes'
import { PainelNaoConformidades } from '../presentation/components/PainelNaoConformidades'
import { tratamentoCentral } from '../../../../app/composicao/ocorrencias'
import { requisitarApi } from '../../../../lib/api'
import { ErroApi } from '../../../../lib/erro-api'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

it('consulta inspeções centrais sem incluir registros demonstrativos', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  vi.spyOn(sessaoOperacional, 'atual').mockReturnValue({
    id: 'ator',
    nome: 'Técnico real',
    email: '',
    perfil: 'tecnico',
    frenteId: 'frente',
  })
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (!url.includes('service-orders?'))
        return new Response('[]', {
          headers: {
            'X-Total-Count': '0',
            'X-Limit': '100',
            'X-Offset': '0',
            'X-Has-Next': 'false',
          },
        })
      return new Response(
        JSON.stringify([
          {
            id: 'ordem-central',
            equipmentId: 'equipamento-central',
            workFrontId: 'frente',
            createdBy: 'ator',
            status: 'IN_PROGRESS',
            version: 2,
            openedAt: '2026-12-12T10:00:00Z',
            responsibleId: 'ator',
            startedAt: '2026-12-12T10:01:00Z',
            completedAt: null,
            context: {
              fleetNumber: 'FL-REAL',
              equipmentName: 'Máquina real',
              manufacturerName: 'Fabricante real',
              categoryName: 'Escavadeira',
              workFrontName: 'Frente real',
              authorName: 'Técnico real',
              responsibleName: 'Técnico real',
              checklistName: 'Inspeção real',
              progress: 50,
            },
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
      )
    }),
  )
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(MemoryRouter, {}, children)
  const { result } = renderHook(() => useInspecoes(), { wrapper })
  await waitFor(() =>
    expect(result.current.inspecoesVisiveis.map((item) => item.id)).toEqual(['ordem-central']),
  )
  expect(result.current.inspecoesVisiveis[0].equipamento?.frota).toBe('FL-REAL')
  expect(result.current.inspecoesVisiveis[0].situacao).toBe('EM_ANDAMENTO')
  const contarConsultas = () =>
    vi.mocked(fetch).mock.calls.filter(([url]) => String(url).includes('service-orders?')).length
  const antes = contarConsultas()
  await act(async () => {
    await requisitarApi('service-orders/ordem-central/start', { method: 'POST', body: '{}' })
  })
  await waitFor(() => expect(contarConsultas()).toBeGreaterThan(antes))
})

it('cancela a ordem iniciada pelo UUID e versão da ordem, sem cancelar a reserva', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  vi.spyOn(sessaoOperacional, 'atual').mockReturnValue({
    id: 'gestor',
    nome: 'Gestor',
    email: '',
    perfil: 'administrador',
    frenteId: 'frente',
  })
  const ordem = {
    id: 'ordem-iniciada',
    equipmentId: 'maquina',
    workFrontId: 'frente',
    status: 'IN_PROGRESS',
    version: 8,
    startedAt: '2026-12-16T10:00:00Z',
    context: {
      fleetNumber: 'FL-REAL',
      equipmentName: 'Máquina',
      manufacturerName: 'Marca',
      categoryName: 'Trator',
      workFrontName: 'Frente',
      progress: 25,
    },
  }
  const transporte = vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method === 'POST' && url.endsWith('/service-orders/ordem-iniciada/cancel')) {
      ordem.status = 'CANCELLED'
      return new Response(JSON.stringify(ordem))
    }
    return new Response(JSON.stringify(url.includes('service-orders?') ? [ordem] : []), {
      headers: { 'X-Has-Next': 'false', 'X-Total-Count': '1', 'X-Limit': '100', 'X-Offset': '0' },
    })
  })
  vi.stubGlobal('fetch', transporte)
  function Registros() {
    return <RegistrosInspecoes estado={useInspecoes()} />
  }
  render(
    <MemoryRouter>
      <Registros />
    </MemoryRouter>,
  )
  const usuario = userEvent.setup()
  await usuario.click(await screen.findByRole('button', { name: 'Cancelar ordem de serviço' }))
  await usuario.type(
    screen.getByLabelText('Motivo do cancelamento da ordem'),
    'Execução interrompida',
  )
  await usuario.click(screen.getByRole('button', { name: 'Confirmar cancelamento da ordem' }))
  await screen.findByText('Ordem de serviço cancelada no servidor.')
  expect(
    transporte.mock.calls
      .filter(([, init]) => init?.method === 'POST')
      .map(([url, init]) => [url.split('/api/v1/').at(-1), JSON.parse(String(init?.body))]),
  ).toEqual([
    [
      'service-orders/ordem-iniciada/cancel',
      { expectedVersion: 8, reason: 'Execução interrompida' },
    ],
  ])
})

it('envia ordenação, busca literal e período de Recife na consulta central da lista', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  vi.spyOn(sessaoOperacional, 'atual').mockReturnValue({
    id: 'gestor',
    nome: 'Gestor',
    email: '',
    perfil: 'administrador',
    frenteId: 'frente',
  })
  const transporte = vi.fn(
    async (_url: string) =>
      new Response('[]', {
        headers: { 'X-Has-Next': 'false', 'X-Total-Count': '0', 'X-Limit': '100', 'X-Offset': '0' },
      }),
  )
  vi.stubGlobal('fetch', transporte)
  function Registros() {
    return <RegistrosInspecoes estado={useInspecoes()} />
  }
  render(
    <MemoryRouter
      initialEntries={['/inspecoes?busca=FL-123&inicio=2026-12-15&fim=2026-12-16&ordem=latest']}
    >
      <Registros />
    </MemoryRouter>,
  )
  await waitFor(() => {
    const chamada = transporte.mock.calls.find(
      ([url]) => url.includes('service-orders?') && url.includes('q=FL-123'),
    )
    expect(chamada).toBeDefined()
    const parametros = new URL(chamada![0], 'http://localhost').searchParams
    expect(parametros.get('workFrontId')).toBe('frente')
    expect(parametros.get('sort')).toBe('latest')
    expect(parametros.get('from')).toBe('2026-12-15T03:00:00.000Z')
    expect(parametros.get('to')).toBe('2026-12-17T03:00:00.000Z')
  })
})

it('recupera NC com origem e ciclo centrais, sem exemplos locais', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  vi.spyOn(sessaoOperacional, 'atual').mockReturnValue({
    id: 'ator',
    nome: 'Gestor real',
    email: '',
    perfil: 'administrador',
    frenteId: 'frente',
  })
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async (url: string) =>
        new Response(
          JSON.stringify(
            url.includes('nonconformities?')
              ? [
                  {
                    id: 'nc-central',
                    descricao: 'Vazamento central',
                    criticidade: 'HIGH',
                    situacao: 'AWAITING_REVIEW',
                    versao: 3,
                    responsavel_id: 'executor',
                    prazo_conclusao_em: null,
                    aberta_em: '2026-12-12T10:00:00Z',
                    concluida_em: null,
                    cycleId: 'ciclo-central',
                    orderId: 'ordem-central',
                    equipmentId: 'equipamento-central',
                    fleetNumber: 'FL-REAL',
                    equipmentName: 'Máquina real',
                    itemDescription: 'Freio',
                    componentName: 'Hidráulica',
                    defectTypeName: 'Vazamento',
                    responsibleName: 'Executor real',
                    actionDescription: 'Reparo realizado',
                    executorId: 'executor',
                  },
                ]
              : [],
          ),
          {
            headers: {
              'X-Total-Count': '0',
              'X-Limit': '100',
              'X-Offset': '0',
              'X-Has-Next': 'false',
            },
          },
        ),
    ),
  )
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(MemoryRouter, {}, children)
  const { result } = renderHook(() => useInspecoes(), { wrapper })
  await waitFor(() =>
    expect(result.current.naoConformidadesVisiveis.map((item) => item.id)).toEqual(['nc-central']),
  )
  expect(result.current.naoConformidadesVisiveis[0].situacao).toBe('AGUARDANDO_VERIFICACAO')
  expect(result.current.naoConformidadesVisiveis[0].inspecaoCodigo).toBe('ordem-central')
  const item = result.current.naoConformidadesVisiveis[0]
  vi.spyOn(tratamentoCentral, 'obter').mockResolvedValue(item)
  vi.spyOn(tratamentoCentral, 'responsaveis').mockResolvedValue([
    { id: 'executor', nome: 'Executor real' },
  ])
  const decidir = vi
    .spyOn(tratamentoCentral, 'decidir')
    .mockRejectedValue(
      new ErroApi(409, 'O ciclo foi alterado. Recarregue antes de decidir.', 'VERSION_CONFLICT'),
    )
  render(
    <MemoryRouter>
      <PainelNaoConformidades estado={{ ...result.current, idExpandido: 'nc-central' }} />
    </MemoryRouter>,
  )
  const usuario = userEvent.setup()
  await usuario.type(await screen.findByLabelText('Observação da decisão'), 'Correção conferida')
  await usuario.click(screen.getByRole('button', { name: 'Aprovar ciclo' }))
  await waitFor(() =>
    expect(decidir).toHaveBeenCalledWith(
      'nc-central',
      3,
      'ciclo-central',
      true,
      'Correção conferida',
    ),
  )
  expect(await screen.findByRole('alert')).toHaveTextContent('O ciclo foi alterado')
})

it('restaura filtros de NC pela URL e envia busca e situação à consulta central', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  vi.spyOn(sessaoOperacional, 'atual').mockReturnValue({
    id: 'gestor',
    nome: 'Gestor',
    email: '',
    perfil: 'administrador',
    frenteId: 'frente',
  })
  const transporte = vi.fn(
    async (_url: string) =>
      new Response('[]', {
        headers: { 'X-Has-Next': 'false', 'X-Total-Count': '0', 'X-Limit': '100', 'X-Offset': '0' },
      }),
  )
  vi.stubGlobal('fetch', transporte)
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(
      MemoryRouter,
      {
        initialEntries: [
          '/inspecoes?aba=nao-conformidades&buscaNC=freio&situacaoNC=AGUARDANDO_VERIFICACAO',
        ],
      },
      children,
    )
  const { result } = renderHook(() => useInspecoes(), { wrapper })
  await waitFor(() => expect(result.current.termoNaoConformidade).toBe('freio'))
  await waitFor(() =>
    expect(
      transporte.mock.calls.some(
        ([url]) =>
          url.includes('nonconformities?') &&
          new URL(url, 'http://localhost').searchParams.get('q') === 'freio' &&
          new URL(url, 'http://localhost').searchParams.get('status') === 'AWAITING_REVIEW',
      ),
    ).toBe(true),
  )
})

it('aplica os filtros visuais de NC no servidor e conserva critérios da outra seção na URL', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  vi.spyOn(sessaoOperacional, 'atual').mockReturnValue({
    id: 'gestor',
    nome: 'Gestor',
    email: '',
    perfil: 'administrador',
    frenteId: 'frente',
  })
  const transporte = vi.fn(
    async (_url: string) =>
      new Response('[]', {
        headers: { 'X-Has-Next': 'false', 'X-Total-Count': '0', 'X-Limit': '100', 'X-Offset': '0' },
      }),
  )
  vi.stubGlobal('fetch', transporte)
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(
      MemoryRouter,
      {
        initialEntries: [
          '/inspecoes?aba=nao-conformidades&buscaNC=freio&busca=FL-REAL&inicio=2026-12-01',
        ],
      },
      children,
    )
  const { result } = renderHook(() => useInspecoes(), { wrapper })
  await waitFor(() => expect(result.current.carregando).toBe(false))
  act(() =>
    result.current.definirFiltrosNaoConformidade({
      equipamento: 'maquina',
      criticidade: 'CRITICA',
      inicio: '2026-12-15',
      fim: '2026-12-16',
    }),
  )
  await waitFor(() =>
    expect(
      transporte.mock.calls.some(([url]) => {
        const q = new URL(url, 'http://localhost').searchParams
        return (
          url.includes('nonconformities?') &&
          q.get('equipmentId') === 'maquina' &&
          q.get('severity') === 'CRITICAL' &&
          q.get('q') === 'freio' &&
          q.get('from') === '2026-12-15T03:00:00.000Z' &&
          q.get('to') === '2026-12-17T03:00:00.000Z'
        )
      }),
    ).toBe(true),
  )
  expect(result.current.termo).toBe('FL-REAL')
  expect(result.current.inicioOrdem).toBe('2026-12-01')
  act(() => result.current.limparFiltrosNaoConformidade())
  await waitFor(() => expect(result.current.termoNaoConformidade).toBe(''))
  expect(result.current.filtrosNaoConformidade).toEqual({
    equipamento: 'TODOS',
    criticidade: 'TODAS',
    inicio: '',
    fim: '',
  })
  expect(result.current.termo).toBe('FL-REAL')
  expect(result.current.inicioOrdem).toBe('2026-12-01')
})

it('torna a falha central visível sem consultar exemplos e permite repetir a consulta', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  vi.spyOn(sessaoOperacional, 'atual').mockReturnValue({
    id: 'gestor',
    nome: 'Gestor',
    email: '',
    perfil: 'administrador',
    frenteId: 'frente',
  })
  const transporte = vi.fn(
    async () =>
      new Response(
        JSON.stringify({ code: 'UNAVAILABLE', detail: 'Consulta central indisponível' }),
        { status: 503 },
      ),
  )
  vi.stubGlobal('fetch', transporte)
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(MemoryRouter, {}, children)
  const { result } = renderHook(() => useInspecoes(), { wrapper })
  await waitFor(() => expect(result.current.erroConsulta).toBeTruthy())
  expect(result.current.inspecoesVisiveis).toEqual([])
  expect(result.current.naoConformidadesVisiveis).toEqual([])
  const antes = transporte.mock.calls.length
  act(() => result.current.recarregar())
  await waitFor(() => expect(transporte.mock.calls.length).toBeGreaterThan(antes))
})
