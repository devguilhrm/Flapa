import type { DadosExecucaoChecklist } from '../domain/dados'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { execucaoChecklistService } from '../../../../app/composicao/execucao-checklist'
import { concluirChecklist } from '../../../../app/composicao/conclusao-checklist'
import { PaginaChecklistInspecao } from '../presentation/pages/ChecklistInspecaoPagina'

function dadosParaConclusao(): DadosExecucaoChecklist {
  return {
    inspecao: {
      id: 'ordem',
      codigo: 'OS-17',
      equipamento: 'FL-17',
      categoria: 'Trator',
      inspetor: 'Ana',
    },
    revisao: { id: 'revisao', numero: 1, status: 'RASCUNHO', versaoLock: 4, podeEditar: true },
    checklist: {
      id: 'checklist',
      nome: 'Rotina',
      tipo: 'Pré-uso',
      versao: 1,
      grupos: [
        {
          id: 'grupo',
          titulo: 'Geral',
          itens: [
            {
              id: 'item',
              grupo_id: 'grupo',
              codigo: '01',
              descricao: 'Motor',
              instrucao: '',
              obrigatorio: true,
              permiteNa: false,
              exigeObservacaoNc: false,
              exigeEvidenciaNc: false,
            },
          ],
        },
      ],
    },
    respostas: { item: { condicao: 'CONFORME', observacao: 'Conferido' } },
    pendencias: {},
  }
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

it('reenvia a mesma classificação quando a resposta da selagem é perdida', async () => {
  let perdeuResposta = false
  const transporte = vi.fn(async (url: string) => {
    if (url.endsWith('/ordem'))
      return new Response(JSON.stringify({ status: 'IN_PROGRESS', version: 2 }))
    if (url.endsWith('/seal')) {
      if (!perdeuResposta) {
        perdeuResposta = true
        throw new TypeError('Conexão interrompida')
      }
      return new Response(JSON.stringify({ status: 'SEALED', hash: 'hash-selado', version: 5 }))
    }
    if (url.endsWith('/confirmations') || url.endsWith('/complete')) return new Response('{}')
    if (url.endsWith('/revisao'))
      return new Response(JSON.stringify({ id: 'pdf', hash: 'hash-pdf' }))
    throw new Error(`Rota inesperada: ${url}`)
  })
  vi.stubGlobal('fetch', transporte)
  const pedido = {
    ordemId: 'ordem',
    revisaoId: 'revisao',
    versaoBase: 4,
    selada: false,
    intencao: 'Confirmo o conteúdo.',
    anomalias: [
      {
        id: 'anomalia-estavel',
        itemId: 'item',
        componenteId: 'motor',
        tipoDefeitoId: 'vazamento',
        gravidade: 'HIGH' as const,
        descricao: 'Vazamento no motor',
      },
    ],
  }
  await expect(concluirChecklist(pedido)).rejects.toThrow()
  await expect(concluirChecklist(pedido)).resolves.toMatchObject({ documento: { id: 'pdf' } })
  const selagens = transporte.mock.calls.filter(([url]) => url.endsWith('/seal'))
  expect(selagens).toHaveLength(2)
  const chamadas = vi.mocked(fetch).mock.calls.filter(([url]) => String(url).endsWith('/seal'))
  expect(chamadas[0][1]?.body).toEqual(chamadas[1][1]?.body)
  expect(JSON.parse(String(chamadas[1][1]?.body)).findings).toEqual([
    {
      id: 'anomalia-estavel',
      itemId: 'item',
      componentId: 'motor',
      defectTypeId: 'vazamento',
      severity: 'HIGH',
      description: 'Vazamento no motor',
    },
  ])
})

it('retoma revisão selada e atendimento confirmado sem repetir os comandos já efetivados', async () => {
  const transporte = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith('/ordem'))
      return new Response(JSON.stringify({ status: 'COMPLETED', version: 3 }))
    if (url.endsWith('/revisao') && (!init?.method || init.method === 'GET'))
      return new Response(JSON.stringify({ status: 'SEALED', hash: 'hash-selado' }))
    if (url.endsWith('/confirmations')) return new Response('{}')
    if (url.endsWith('reports/revisions/revisao'))
      return new Response(JSON.stringify({ id: 'pdf', hash: 'hash-pdf' }))
    if (url.endsWith('/reserva'))
      return new Response(JSON.stringify({ status: 'FULFILLED', version: 3, orderId: 'ordem' }))
    throw new Error(`Comando já concluído não deve ser repetido: ${url}`)
  })
  vi.stubGlobal('fetch', transporte)
  await expect(
    concluirChecklist({
      ordemId: 'ordem',
      revisaoId: 'revisao',
      versaoBase: 5,
      selada: true,
      intencao: 'Confirmo o conteúdo.',
      anomalias: [],
      programacaoId: 'reserva',
    }),
  ).resolves.toMatchObject({ documento: { id: 'pdf' }, atendida: true })
  expect(transporte.mock.calls.some(([url]) => /\/(seal|complete|fulfill)$/.test(url))).toBe(false)
})

it('retoma o PDF que falhou depois da conclusão e atende a mesma programação', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  const criarUrl = vi.fn(() => 'blob:documento-real')
  const revogarUrl = vi.fn()
  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL = criarUrl
      static revokeObjectURL = revogarUrl
    },
  )
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  vi.spyOn(execucaoChecklistService, 'carregar').mockResolvedValue(dadosParaConclusao())
  let concluida = false
  let tentativasPdf = 0
  let tentativasDownload = 0
  const transporte = vi.fn(async (url: string, init?: RequestInit) => {
    const rota = url.replace('/api/v1/', '')
    if (rota === 'service-orders/ordem')
      return new Response(
        JSON.stringify({
          status: concluida ? 'COMPLETED' : 'IN_PROGRESS',
          version: concluida ? 3 : 2,
        }),
      )
    if (rota.endsWith('/seal'))
      return new Response(JSON.stringify({ status: 'SEALED', version: 5, hash: 'hash-central' }))
    if (rota.endsWith('/confirmations')) return new Response(JSON.stringify({ status: 'SEALED' }))
    if (rota.endsWith('/complete')) {
      concluida = true
      return new Response(JSON.stringify({ status: 'COMPLETED', version: 3 }))
    }
    if (rota === 'reports/revisions/revisao') {
      tentativasPdf++
      return tentativasPdf === 1
        ? new Response(
            JSON.stringify({
              code: 'REPORT_UNAVAILABLE',
              detail: 'Falha temporária ao emitir PDF.',
            }),
            { status: 500 },
          )
        : new Response(JSON.stringify({ id: 'documento', hash: 'hash-pdf' }))
    }
    if (rota === 'reports/documento/file') {
      tentativasDownload++
      return tentativasDownload === 1
        ? new Response('<html>Proxy indisponível</html>', {
            headers: { 'Content-Type': 'text/html' },
          })
        : new Response('%PDF-1.7', { headers: { 'Content-Type': 'application/pdf' } })
    }
    if (rota === 'schedule/reserva')
      return new Response(JSON.stringify({ version: 2, status: 'RESERVED', orderId: null }))
    if (rota === 'schedule/reserva/fulfill' && init?.method === 'POST')
      return new Response(JSON.stringify({ version: 3, status: 'FULFILLED', orderId: 'ordem' }))
    throw new Error(`Rota inesperada: ${rota}`)
  })
  vi.stubGlobal('fetch', transporte)
  const tela = render(
    <MemoryRouter initialEntries={['/inspecoes/ordem/checklist?programacaoId=reserva']}>
      <PaginaChecklistInspecao inspecaoId="ordem" central />
    </MemoryRouter>,
  )
  await screen.findByRole('heading', { name: 'Rotina' })
  const usuario = userEvent.setup()
  await usuario.click(screen.getByRole('button', { name: 'Revisar e concluir inspeção' }))
  expect(screen.getByLabelText('Conforme', { exact: true })).toBeDisabled()
  await usuario.click(screen.getByLabelText('Confirmo o conteúdo desta revisão e sua conclusão.'))
  await usuario.click(screen.getByRole('button', { name: 'Confirmar conclusão' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Falha temporária ao emitir PDF.')
  await usuario.click(screen.getByRole('button', { name: 'Retomar conclusão' }))
  expect(
    await screen.findByText('Inspeção concluída, PDF emitido e programação atendida.'),
  ).toBeVisible()
  const comandos = transporte.mock.calls.filter(([, init]) => init?.method === 'POST')
  expect(comandos.filter(([url]) => url.endsWith('/complete'))).toHaveLength(1)
  expect(comandos.filter(([url]) => url.endsWith('/fulfill'))).toHaveLength(1)
  expect(comandos.find(([url]) => url.endsWith('/seal'))?.[1]?.body).toBe(
    JSON.stringify({ expectedVersion: 4, findings: [] }),
  )
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: 'Confirmar conclusão' })).not.toBeInTheDocument(),
  )
  await usuario.click(screen.getByRole('button', { name: 'Baixar PDF' }))
  expect(await screen.findByRole('alert')).toBeVisible()
  expect(criarUrl).not.toHaveBeenCalled()
  await usuario.click(screen.getByRole('button', { name: 'Baixar PDF' }))
  await waitFor(() => expect(criarUrl).toHaveBeenCalledOnce())
  tela.unmount()
  expect(revogarUrl).toHaveBeenCalledWith('blob:documento-real')
})

it('permite descartar a classificação e consultar a revisão após conflito de versão', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  const carregar = vi
    .spyOn(execucaoChecklistService, 'carregar')
    .mockResolvedValue(dadosParaConclusao())
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      url.endsWith('/seal')
        ? new Response(
            JSON.stringify({
              code: 'VERSION_CONFLICT',
              detail: 'Revisão alterada por outro usuário.',
            }),
            { status: 409 },
          )
        : new Response(JSON.stringify({ status: 'IN_PROGRESS', version: 2 })),
    ),
  )
  render(
    <MemoryRouter>
      <PaginaChecklistInspecao inspecaoId="ordem" central />
    </MemoryRouter>,
  )
  const usuario = userEvent.setup()
  await usuario.click(await screen.findByRole('button', { name: 'Revisar e concluir inspeção' }))
  await usuario.click(screen.getByLabelText('Confirmo o conteúdo desta revisão e sua conclusão.'))
  await usuario.click(screen.getByRole('button', { name: 'Confirmar conclusão' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Revisão alterada por outro usuário.')
  await usuario.click(
    screen.getByRole('button', { name: 'Descartar classificação e recarregar revisão' }),
  )
  await waitFor(() => expect(carregar).toHaveBeenCalledTimes(2))
  expect(await screen.findByRole('button', { name: 'Revisar e concluir inspeção' })).toBeEnabled()
})

it('exige escolha explícita da criticidade antes de enviar a classificação da NC', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  const dados = dadosParaConclusao()
  dados.respostas.item = { condicao: 'NAO_CONFORME', observacao: 'Vazamento no motor' }
  vi.spyOn(execucaoChecklistService, 'carregar').mockResolvedValue(dados)
  const transporte = vi.fn(async (url: string) => {
    if (url.endsWith('/components'))
      return new Response(JSON.stringify([{ id: 'motor', name: 'Motor' }]))
    if (url.endsWith('/defect-types'))
      return new Response(JSON.stringify([{ id: 'vazamento', name: 'Vazamento' }]))
    if (url.endsWith('/ordem'))
      return new Response(JSON.stringify({ status: 'IN_PROGRESS', version: 2 }))
    if (url.endsWith('/seal'))
      return new Response(JSON.stringify({ status: 'SEALED', hash: 'hash', version: 5 }))
    if (url.endsWith('reports/revisions/revisao'))
      return new Response(JSON.stringify({ id: 'pdf', hash: 'hash-pdf' }))
    return new Response('{}')
  })
  vi.stubGlobal('fetch', transporte)
  render(
    <MemoryRouter>
      <PaginaChecklistInspecao inspecaoId="ordem" central />
    </MemoryRouter>,
  )
  const usuario = userEvent.setup()
  await usuario.click(await screen.findByRole('button', { name: 'Revisar e concluir inspeção' }))
  await screen.findByRole('option', { name: 'Motor' })
  expect(screen.getByLabelText('Criticidade')).toHaveValue('')
  await usuario.selectOptions(screen.getByLabelText('Componente'), 'motor')
  await usuario.selectOptions(screen.getByLabelText('Tipo de defeito'), 'vazamento')
  await usuario.selectOptions(screen.getByLabelText('Criticidade'), 'HIGH')
  await usuario.click(screen.getByLabelText('Confirmo o conteúdo desta revisão e sua conclusão.'))
  await usuario.click(screen.getByRole('button', { name: 'Confirmar conclusão' }))
  expect(await screen.findByText('Inspeção concluída e PDF emitido.')).toBeVisible()
  const selagem = vi.mocked(fetch).mock.calls.find(([url]) => String(url).endsWith('/seal'))
  expect(JSON.parse(String(selagem?.[1]?.body)).findings).toEqual([
    expect.objectContaining({
      itemId: 'item',
      componentId: 'motor',
      defectTypeId: 'vazamento',
      severity: 'HIGH',
      description: 'Vazamento no motor',
    }),
  ])
})
