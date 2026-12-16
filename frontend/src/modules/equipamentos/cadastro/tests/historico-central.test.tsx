import userEvent from '@testing-library/user-event'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { PaginaEquipamentos } from '../presentation/pages/EquipamentosPagina'
import { cadastroCentralEquipamentos } from '../../../../app/composicao/equipamentos'

vi.mock('../../../../app/composicao/sessao', () => ({
  modoDemonstracao: () => false,
  sessaoOperacional: { atual: () => ({ frenteId: 'frente' }) },
}))
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
it('consulta lotações e motivos reais no detalhe, sem reconstruir o passado pelo cadastro atual', async () => {
  vi.spyOn(cadastroCentralEquipamentos, 'consultar').mockResolvedValue({
    equipamentos: [
      {
        id: 'maquina',
        frota: 'FL-REAL',
        fabricante: 'Fabricante',
        categoria: 'Categoria',
        modelo: 'Modelo',
        ativo: true,
        versao: 3,
      },
    ],
    referencias: { fabricantes: [], categorias: [], modelos: [], frentes: [] },
  })
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async (url: string) =>
        new Response(
          JSON.stringify(
            url.endsWith('/readings')
              ? []
              : url.endsWith('/allocations')
                ? [
                    {
                      id: 'lotacao',
                      workFrontId: 'frente-antiga',
                      startedAt: '2026-12-01T10:00:00Z',
                      endedAt: '2026-12-10T10:00:00Z',
                    },
                  ]
                : [
                    {
                      actorId: 'gestor',
                      action: 'TRANSFERRED',
                      reason: 'Transferência auditada',
                      version: 3,
                      occurredAt: '2026-12-10T10:00:00Z',
                    },
                  ],
          ),
        ),
    ),
  )
  render(<PaginaEquipamentos />)
  const botao = await screen.findByRole('button', { name: 'Abrir FL-REAL' })
  await userEvent.click(botao)
  const historico = await screen.findByRole('region', { name: 'Histórico central de FL-REAL' })
  await waitFor(() =>
    expect(within(historico).getByText('Transferência auditada')).toBeInTheDocument(),
  )
  expect(within(historico).getByText('frente-antiga')).toBeInTheDocument()
  expect(within(historico).getByText('gestor')).toBeInTheDocument()
})

it('apresenta falha acionável e recupera o histórico ao tentar novamente', async () => {
  vi.spyOn(cadastroCentralEquipamentos, 'consultar').mockResolvedValue({
    equipamentos: [
      {
        id: 'maquina',
        frota: 'FL-REAL',
        fabricante: 'Fabricante',
        categoria: 'Categoria',
        modelo: 'Modelo',
        ativo: true,
        versao: 3,
      },
    ],
    referencias: { fabricantes: [], categorias: [], modelos: [], frentes: [] },
  })
  vi.stubGlobal(
    'fetch',
    vi.fn().mockRejectedValueOnce(new TypeError('Sem rede')).mockResolvedValue(new Response('[]')),
  )
  render(<PaginaEquipamentos />)
  const pessoa = userEvent.setup()
  await pessoa.click(await screen.findByRole('button', { name: 'Abrir FL-REAL' }))
  const historico = await screen.findByRole('region', { name: 'Histórico central de FL-REAL' })
  expect(await within(historico).findByRole('alert')).toHaveTextContent('Verifique a conexão')
  vi.mocked(fetch).mockImplementation(async () => new Response('[]'))
  await pessoa.click(within(historico).getByRole('button', { name: 'Recarregar histórico' }))
  expect(await within(historico).findByText('Nenhuma alteração registrada.')).toBeInTheDocument()
})

it('descarta o histórico atrasado do equipamento anterior', async () => {
  const equipamentos = ['A', 'B'].map((id) => ({
    id,
    frota: `FL-${id}`,
    fabricante: 'Fabricante',
    categoria: 'Categoria',
    modelo: 'Modelo',
    ativo: true,
    versao: 1,
  }))
  vi.spyOn(cadastroCentralEquipamentos, 'consultar').mockResolvedValue({
    equipamentos,
    referencias: { fabricantes: [], categorias: [], modelos: [], frentes: [] },
  })
  let responder: (resposta: Response) => void = () => {}
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      url.includes('/A/')
        ? new Promise<Response>((resolve) => {
            responder = resolve
          })
        : Promise.resolve(new Response('[]')),
    ),
  )
  render(<PaginaEquipamentos />)
  const pessoa = userEvent.setup()
  await pessoa.click(await screen.findByRole('button', { name: 'Abrir FL-A' }))
  await pessoa.click(screen.getByRole('button', { name: 'Abrir FL-B' }))
  const historico = await screen.findByRole('region', { name: 'Histórico central de FL-B' })
  expect(await within(historico).findByText('Nenhuma alteração registrada.')).toBeInTheDocument()
  await act(async () => {
    responder(
      new Response(
        JSON.stringify([
          {
            actorId: 'antigo',
            action: 'TRANSFERRED',
            reason: 'Motivo de outra máquina',
            version: 1,
            occurredAt: '2026-12-10T10:00:00Z',
          },
        ]),
      ),
    )
  })
  expect(screen.queryByText('Motivo de outra máquina')).not.toBeInTheDocument()
})
