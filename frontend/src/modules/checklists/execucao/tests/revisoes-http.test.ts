import { afterEach, expect, it, vi } from 'vitest'
import { criarExecucaoHttp } from '../infrastructure/execucao-http'
const antigo = {
  id: 'antiga',
  number: 1,
  status: 'SEALED',
  version: 4,
  sourceRevisionId: null,
  reason: null,
}
const atual = {
  id: 'atual',
  number: 2,
  status: 'DRAFT',
  version: 1,
  sourceRevisionId: 'antiga',
  reason: 'Corrigir',
}
const base = {
  checklist: { id: 'modelo', name: 'Rotina preservada', number: 1 },
  items: [],
  evidence: [],
  findings: [],
}
function configurar() {
  const respostas: Record<string, unknown> = {
    'service-orders/os': { id: 'os', status: 'COMPLETED' },
    'service-orders/os/history': { revisions: [atual, antigo] },
    'service-orders/revisions/antiga': {
      id: 'antiga',
      version: 4,
      status: 'SEALED',
      responses: [],
    },
    'service-orders/revisions/atual': { id: 'atual', version: 1, status: 'DRAFT', responses: [] },
    'service-orders/revisions/antiga/content': base,
    'service-orders/revisions/atual/content': base,
    'service-orders/revisions/antiga/pending': {},
    'service-orders/revisions/atual/pending': {},
  }
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const path = url.replace('/api/v1/', '')
      if (!(path in respostas)) throw new Error(`Rota inesperada: ${path}`)
      return new Response(JSON.stringify(respostas[path]))
    }),
  )
  return respostas
}
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
it('seleciona revisão histórica pelo UUID da URL e preserva somente leitura', async () => {
  configurar()
  const dados = await criarExecucaoHttp().carregar('os', 'antiga')
  expect(dados.revisao).toMatchObject({
    id: 'antiga',
    numero: 1,
    status: 'SELADA',
    podeEditar: false,
  })
  expect(dados.revisao.podeRetificar).toBe(false)
  expect(dados.revisoes).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ id: 'antiga', numero: 1 }),
      expect.objectContaining({ id: 'atual', numero: 2 }),
    ]),
  )
})
it('recusa revisão fora do histórico sem buscar seu conteúdo', async () => {
  configurar()
  await expect(criarExecucaoHttp().carregar('os', 'outra-os')).rejects.toMatchObject({
    status: 404,
  })
  expect(fetch).not.toHaveBeenCalledWith(
    expect.stringContaining('revisions/outra-os'),
    expect.anything(),
  )
})
it('retificação conserva todas as identidades e classificações das NCs de origem', async () => {
  const respostas = configurar()
  respostas['service-orders/revisions/antiga/content'] = {
    ...base,
    findings: [
      {
        id: 'nc-1',
        itemId: 'item',
        componentId: 'motor',
        defectTypeId: 'vazamento',
        severity: 'HIGH',
        description: 'Vazamento',
      },
      {
        id: 'nc-2',
        itemId: 'item',
        componentId: 'freio',
        defectTypeId: 'desgaste',
        severity: 'CRITICAL',
        description: 'Desgaste',
      },
    ],
  }
  const dados = await criarExecucaoHttp().carregar('os')
  expect(dados.anomaliasExistentes).toMatchObject([
    { id: 'nc-1', itemId: 'item', componenteId: 'motor', gravidade: 'HIGH', existente: true },
    { id: 'nc-2', itemId: 'item', componenteId: 'freio', gravidade: 'CRITICAL', existente: true },
  ])
})
