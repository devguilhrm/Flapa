import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { tratamentoCentral } from '../../../../app/composicao/ocorrencias'
import { sessaoOperacional } from '../../../../app/composicao/sessao'
import { converterNaoConformidade, type NcDto } from '../infrastructure/api/nao-conformidade'
import { TratamentoCentral } from '../presentation/components/TratamentoCentral'

afterEach(() => vi.restoreAllMocks())
it('outra sessão recupera ações e decisões das tentativas preservadas', async () => {
  const dto: NcDto = {
    id: 'nc',
    descricao: 'Freio',
    criticidade: 'HIGH',
    situacao: 'COMPLETED',
    versao: 6,
    history: [],
    cycleId: null,
    responsavel_id: 'executor',
    prazo_conclusao_em: null,
    orderId: 'os',
    equipmentId: 'equipamento',
    fleetNumber: 'FL-01',
    equipmentName: 'Trator',
    itemDescription: 'Freio',
    componentName: 'Vedação',
    defectTypeName: 'Vazamento',
    responsibleName: 'Ana',
    actionDescription: null,
    executorId: 'executor',
    cycles: [
      {
        id: 'ciclo-1',
        absenceReason: 'Câmera indisponível para a primeira tentativa',
        number: 1,
        startedAt: '2026-12-26T10:00:00Z',
        submittedAt: '2026-12-26T11:00:00Z',
        closedAt: '2026-12-26T12:00:00Z',
        actions: [
          {
            id: 'acao-1',
            executorId: 'executor',
            executorName: 'Ana',
            description: 'Primeira troca da vedação',
            startedAt: '2026-12-26T10:00:00Z',
            completedAt: '2026-12-26T11:00:00Z',
          },
        ],
        decision: {
          id: 'decisao-1',
          verifierId: 'gestor',
          verifierName: 'Beto',
          result: 'REJECTED',
          observation: 'Vazamento persiste',
          reviewedAt: '2026-12-26T12:00:00Z',
        },
      },
      {
        id: 'ciclo-2',
        evidence: [
          {
            id: 'foto-correcao',
            name: 'correction.png',
            contentType: 'image/png',
            sha256: 'a'.repeat(64),
            uploadedAt: '2026-12-26T14:00:00Z',
          },
        ],
        number: 2,
        startedAt: '2026-12-26T13:00:00Z',
        submittedAt: '2026-12-26T14:00:00Z',
        closedAt: '2026-12-26T15:00:00Z',
        actions: [
          {
            id: 'acao-2',
            executorId: 'executor',
            executorName: 'Ana',
            description: 'Substituição do conjunto',
            startedAt: '2026-12-26T13:00:00Z',
            completedAt: '2026-12-26T14:00:00Z',
          },
        ],
        decision: {
          id: 'decisao-2',
          verifierId: 'gestor',
          verifierName: 'Beto',
          result: 'APPROVED',
          observation: 'Estanqueidade conferida',
          reviewedAt: '2026-12-26T15:00:00Z',
        },
      },
    ],
  }
  const item = converterNaoConformidade(dto)
  vi.spyOn(sessaoOperacional, 'atual').mockReturnValue(null)
  vi.spyOn(tratamentoCentral, 'obter').mockResolvedValue(item)
  vi.spyOn(tratamentoCentral, 'responsaveis').mockResolvedValue([])
  render(
    <MemoryRouter>
      <TratamentoCentral id="nc" aoAtualizar={vi.fn()} />
    </MemoryRouter>,
  )
  expect(await screen.findByRole('region', { name: 'Tentativas de correção' })).toBeVisible()
  expect(screen.getByText('Primeira troca da vedação')).toBeVisible()
  expect(screen.getByText('Substituição do conjunto')).toBeVisible()
  expect(screen.getByText(/Câmera indisponível para a primeira tentativa/)).toBeVisible()
  expect(screen.getByRole('button', { name: 'Consultar foto correction.png' })).toBeVisible()
  expect(screen.getByText(/Vazamento persiste/)).toBeVisible()
  expect(screen.getByText(/Estanqueidade conferida/)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Aprovar ciclo' })).not.toBeInTheDocument()
})

vi.mock('../../../equipamentos/api/presentation/DecisaoLiberacao', () => ({
  DecisaoLiberacao: () => null,
}))

it('oferece a consulta de reinspeções compatíveis para verificação independente', async () => {
  const item = converterNaoConformidade({
    id: 'nc',
    descricao: 'Freio',
    criticidade: 'HIGH',
    situacao: 'AWAITING_REVIEW',
    versao: 3,
    responsavel_id: 'executor',
    prazo_conclusao_em: null,
    cycleId: 'ciclo',
    orderId: 'os',
    equipmentId: 'eq',
    fleetNumber: 'FL',
    equipmentName: 'Trator',
    itemDescription: 'Freio',
    componentName: 'Freio',
    defectTypeName: 'Vazamento',
    responsibleName: 'Ana',
    actionDescription: 'Reparo',
    executorId: 'executor',
  })
  vi.spyOn(sessaoOperacional, 'atual').mockReturnValue({
    id: 'gestor',
    nome: 'Gestor',
    email: '',
    perfil: 'administrador',
    frenteId: 'frente',
  })
  vi.spyOn(tratamentoCentral, 'obter').mockResolvedValue(item)
  vi.spyOn(tratamentoCentral, 'responsaveis').mockResolvedValue([])
  render(
    <MemoryRouter>
      <TratamentoCentral id="nc" aoAtualizar={vi.fn()} />
    </MemoryRouter>,
  )
  expect(
    await screen.findByRole('button', { name: 'Consultar reinspeções compatíveis' }),
  ).toBeVisible()
})
