import { afterEach, expect, it, vi } from 'vitest'
import { criarExecucaoHttp } from '../infrastructure/execucao-http'
import { criarExecucaoChecklist } from '../application/executar'

afterEach(() => vi.unstubAllGlobals())
it('retoma a revisão histórica com perguntas, regras, evidências e pendências centrais', async () => {
  const dados: Record<string, unknown> = {
    'service-orders/os': {
      id: 'os',
      equipmentId: 'equipamento',
      createdBy: 'ator',
      context: {
        fleetNumber: 'FL-REAL',
        equipmentName: 'Modelo real',
        categoryName: 'Trator',
        responsibleName: 'Ana real',
      },
    },
    'service-orders/os/history': {
      revisions: [
        { id: 'anterior', number: 1, status: 'SEALED', version: 5 },
        { id: 'atual', number: 2, status: 'DRAFT', version: 3 },
      ],
    },
    'service-orders/revisions/atual': {
      id: 'atual',
      checklistVersionId: 'versao',
      version: 3,
      status: 'DRAFT',
      responses: [{ itemId: 'item', condition: 'NONCONFORMING', observation: 'Vazamento' }],
    },
    'service-orders/revisions/atual/content': {
      meterConfiguration: {
        id: 'politica',
        version: 1,
        hourMeter: 'REQUIRED',
        odometer: 'NOT_APPLICABLE',
      },
      checklist: { id: 'versao', name: 'Pr?-uso', number: 4 },
      items: [
        {
          id: 'item',
          grupo_id: 'grupo',
          codigo: '01',
          descricao: 'Motor',
          ordem: 3,
          instrucao: 'Verificar com o motor desligado',
          obrigatorio: true,
          permite_nao_aplicavel: false,
          exige_observacao_nao_conformidade: true,
          exige_evidencia_nao_conformidade: true,
          group_title: 'Mecânica',
        },
        {
          id: 'segundo-item',
          grupo_id: 'segundo-grupo',
          codigo: '02',
          descricao: 'Cinto',
          ordem: 1,
          group_title: 'Segurança',
        },
      ],
      evidence: [{ id: 'foto', itemId: 'item', name: 'motor.png' }],
    },
    'service-orders/revisions/atual/pending': { item: ['FINDING_REQUIRED'] },
  }
  const transporte = vi.fn(async (url: string) => {
    const caminho = url.replace('/api/v1/', '')
    if (!(caminho in dados)) throw new Error(`Rota inesperada: ${caminho}`)
    return new Response(JSON.stringify(dados[caminho]))
  })
  vi.stubGlobal('fetch', transporte)
  const resultado = await criarExecucaoHttp().carregar('os')
  expect(resultado.inspecao).toMatchObject({
    equipamento: 'FL-REAL Modelo real',
    categoria: 'Trator',
    inspetor: 'Ana real',
  })
  expect(resultado.revisao).toEqual({
    id: 'atual',
    numero: 2,
    status: 'RASCUNHO',
    versaoLock: 3,
    podeEditar: true,
    podeRetificar: false,
    historica: false,
  })
  expect(resultado.configuracaoMedidores).toEqual({
    id: 'politica',
    version: 1,
    hourMeter: 'REQUIRED',
    odometer: 'NOT_APPLICABLE',
  })
  expect(resultado.checklist).toMatchObject({ id: 'versao', nome: 'Pr?-uso', versao: 4 })
  expect(resultado.checklist.grupos.map((grupo) => grupo.id)).toEqual(['grupo', 'segundo-grupo'])
  expect(resultado.checklist.grupos[0].itens[0]).toMatchObject({
    id: 'item',
    instrucao: 'Verificar com o motor desligado',
    permiteNa: false,
    exigeEvidenciaNc: true,
  })
  expect(resultado.respostas.item).toMatchObject({
    condicao: 'NAO_CONFORME',
    evidenciaIds: ['foto'],
    evidenciaNome: 'motor.png',
  })
  expect(resultado.pendencias).toEqual({ item: ['FINDING_REQUIRED'] })
  const http = criarExecucaoHttp()
  expect((await criarExecucaoChecklist(http, http).carregar('os')).pendencias).toEqual({
    item: ['FINDING_REQUIRED'],
  })
})
it('retorna ausência de revisão sem procurar uma revisão fictícia', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async (url: string) =>
        new Response(JSON.stringify(url.endsWith('/history') ? { revisions: [] } : { id: 'os' })),
    ),
  )
  await expect(criarExecucaoHttp().carregar('os')).rejects.toMatchObject({ status: 404 })
})
