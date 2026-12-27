import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { tratamentoCentral } from '../../../../app/composicao/ocorrencias'
import { sessaoOperacional } from '../../../../app/composicao/sessao'
import { converterNaoConformidade } from '../infrastructure/api/nao-conformidade'
import { TratamentoCentral } from '../presentation/components/TratamentoCentral'

beforeEach(() => {
  localStorage.clear()
  vi.spyOn(sessaoOperacional, 'atual').mockReturnValue({
    id: 'gestor',
    nome: 'Gestor',
    email: '',
    perfil: 'administrador',
    frenteId: 'frente',
  })
  vi.spyOn(tratamentoCentral, 'obter').mockResolvedValue(
    converterNaoConformidade({
      id: 'nc',
      descricao: 'Freio',
      criticidade: 'HIGH',
      situacao: 'COMPLETED',
      versao: 6,
      responsavel_id: 'executor',
      prazo_conclusao_em: null,
      cycleId: null,
      orderId: 'os',
      equipmentId: 'equipamento',
      sourceRevisionId: 'revisao-origem',
      currentRevisionId: 'revisao',
      currentRevisionStatus: 'SEALED',
      fleetNumber: 'FL-01',
      equipmentName: 'Trator',
      itemDescription: 'Freio',
      componentName: 'Vedação',
      defectTypeName: 'Vazamento',
      responsibleName: 'Ana',
      actionDescription: null,
      executorId: 'executor',
    }),
  )
  vi.spyOn(tratamentoCentral, 'responsaveis').mockResolvedValue([])
  vi.stubGlobal('navigator', {
    ...navigator,
    locks: {
      request: async (_name: string, _options: unknown, run: (lock: object) => Promise<unknown>) =>
        run({}),
    },
  })
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  localStorage.clear()
})
const history = { items: [], total: 0, limit: 50, offset: 0, hasNext: false }
function montar() {
  return render(
    <MemoryRouter>
      <TratamentoCentral id="nc" aoAtualizar={vi.fn()} />
    </MemoryRouter>,
  )
}
it('a NC resolvida ainda exibe o estado central bloqueado, sem anunciar liberação', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            equipmentId: 'equipamento',
            equipmentVersion: 1,
            state: 'BLOCKED',
            reason: 'ACTIVE_HIGH_NONCONFORMITY',
            latestDecision: null,
            restrictedHistory: false,
            evaluatedAt: '2026-12-26T10:00:00Z',
            history,
          }),
        ),
    ),
  )
  montar()
  const painel = await screen.findByRole('region', { name: 'Liberação de uso' })
  expect(await within(painel).findByText('Bloqueado')).toBeVisible()
  expect(within(painel).queryByText('Liberado')).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Consultar inspeção de origem' })).toHaveAttribute(
    'href',
    '/inspecoes/os/checklist?revisaoId=revisao-origem',
  )
})
it('recupera o mesmo comando após ACK perdido e recarga da tela', async () => {
  let recibo: unknown = null
  const corpos: Record<string, unknown>[] = []
  const transporte = vi.fn(async (_url: string, init?: RequestInit) => {
    if (init?.method === 'POST') {
      const comando = JSON.parse(String(init.body))
      corpos.push(comando)
      if (!recibo)
        recibo = {
          ...comando,
          equipmentId: 'equipamento',
          revisionId: 'revisao',
          orderId: 'os',
          actorId: 'gestor',
          actorName: 'Gestor',
          workFrontId: 'frente',
          equipmentVersion: 2,
          decidedAt: '2026-12-26T10:00:00Z',
          supersedesId: null,
        }
      if (corpos.length === 1) throw new TypeError('ACK perdido')
      return new Response(JSON.stringify(recibo))
    }
    return new Response(
      JSON.stringify({
        equipmentId: 'equipamento',
        equipmentVersion: recibo ? 2 : 1,
        state: recibo ? 'RELEASED' : 'UNRECORDED',
        reason: recibo ? 'DECISION' : 'NO_DECISION',
        latestDecision: recibo,
        restrictedHistory: false,
        evaluatedAt: '2026-12-26T10:00:00Z',
        history: { ...history, items: recibo ? [recibo] : [], total: recibo ? 1 : 0 },
      }),
    )
  })
  vi.stubGlobal('fetch', transporte)
  const primeira = montar()
  const usuario = userEvent.setup()
  await usuario.selectOptions(await screen.findByLabelText('Decisão de uso'), 'release')
  fireEvent.change(screen.getByLabelText('Motivo da decisão'), {
    target: { value: 'Inspeção conferida' },
  })
  await usuario.click(screen.getByRole('button', { name: 'Registrar decisão' }))
  await screen.findByText(/Verifique a conexão/)
  primeira.unmount()
  montar()
  await usuario.click(await screen.findByRole('button', { name: 'Reenviar decisão' }))
  await waitFor(() => expect(corpos).toHaveLength(2))
  expect(corpos[1]).toEqual(corpos[0])
  expect(corpos[0].expectedEquipmentVersion).toBe(1)
  await screen.findByText('Decisão registrada no servidor.')
})
