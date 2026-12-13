import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { execucaoChecklistService } from '../../../../app/composicao/execucao-checklist'
import { preferenciaModoChecklist } from '../../../../app/composicao/checklists'
import type { DadosExecucaoChecklist } from '../domain/dados'
import { PaginaChecklistInspecao } from '../presentation/pages/ChecklistInspecaoPagina'

const dados: DadosExecucaoChecklist = {
  inspecao: {
    id: 'ordem',
    codigo: 'OS-1',
    equipamento: 'FL-1',
    categoria: 'Trator',
    inspetor: 'Ana',
  },
  revisao: { id: 'revisao', numero: 1, status: 'RASCUNHO', versaoLock: 3, podeEditar: true },
  checklist: {
    id: 'checklist',
    nome: 'Pré-uso central',
    tipo: '',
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
            descricao: 'Estado',
            instrucao: '',
            obrigatorio: true,
            permiteNa: true,
            exigeObservacaoNc: false,
            exigeEvidenciaNc: false,
          },
        ],
      },
    ],
  },
  respostas: {
    item: {
      condicao: 'CONFORME',
      observacao: 'Conferido',
      evidenciaIds: ['foto-id'],
      evidenciaNome: 'foto.png',
    },
  },
  pendencias: {},
}
beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(
    'flapa-preferencias-interface',
    JSON.stringify({ salvarRascunhoAutomaticamente: false }),
  )
  vi.spyOn(preferenciaModoChecklist, 'carregar').mockReturnValue(false)
  vi.spyOn(execucaoChecklistService, 'carregar').mockResolvedValue(structuredClone(dados))
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function pagina() {
  return render(
    <MemoryRouter initialEntries={['/inspecoes/ordem/checklist']}>
      <Routes>
        <Route path="/inspecoes/:inspecaoId/checklist" element={<PaginaChecklistInspecao />} />
      </Routes>
    </MemoryRouter>,
  )
}

it('retira foto somente depois do ACK e usa a versão retornada na próxima gravação', async () => {
  let confirmar!: (resposta: Response) => void
  const transporte = vi
    .fn()
    .mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          confirmar = resolve
        }),
    )
    .mockResolvedValueOnce(new Response(JSON.stringify({ version: 5 })))
  vi.stubGlobal('fetch', transporte)
  const usuario = userEvent.setup()
  pagina()
  await usuario.click(await screen.findByRole('button', { name: 'Remover evidência foto.png' }))
  await usuario.type(screen.getByLabelText('Motivo da remoção de foto.png'), 'Foto incorreta')
  await usuario.click(screen.getByRole('button', { name: 'Confirmar remoção de foto.png' }))
  await waitFor(() => expect(transporte).toHaveBeenCalledTimes(1))
  expect(transporte.mock.calls[0][0]).toBe(
    '/api/v1/service-orders/revisions/revisao/evidence/foto-id/remove',
  )
  expect(JSON.parse(transporte.mock.calls[0][1].body)).toEqual({
    expectedVersion: 3,
    reason: 'Foto incorreta',
  })
  expect(screen.getByText('Arquivo selecionado: foto.png')).toBeInTheDocument()
  await act(async () => confirmar(new Response(JSON.stringify({ version: 4 }))))
  await waitFor(() =>
    expect(screen.queryByText('Arquivo selecionado: foto.png')).not.toBeInTheDocument(),
  )
  expect(screen.getByLabelText('Anexar evidência (opcional)')).toHaveFocus()
  await usuario.click(screen.getAllByRole('button', { name: 'Salvar rascunho' })[0])
  await waitFor(() => expect(transporte).toHaveBeenCalledTimes(2))
  expect(JSON.parse(transporte.mock.calls[1][1].body).expectedVersion).toBe(4)
})

it('conflito conserva foto e motivo e não repete o comando com outra versão', async () => {
  const transporte = vi.fn(
    async () =>
      new Response(JSON.stringify({ code: 'VERSION_CONFLICT', detail: 'Revisão alterada.' }), {
        status: 409,
      }),
  )
  vi.stubGlobal('fetch', transporte)
  const usuario = userEvent.setup()
  pagina()
  await usuario.click(await screen.findByRole('button', { name: 'Remover evidência foto.png' }))
  await usuario.type(screen.getByLabelText('Motivo da remoção de foto.png'), 'Foto incorreta')
  await usuario.click(screen.getByRole('button', { name: 'Confirmar remoção de foto.png' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Revisão alterada.')
  expect(screen.getByText('Arquivo selecionado: foto.png')).toBeInTheDocument()
  expect(screen.getByLabelText('Motivo da remoção de foto.png')).toHaveValue('Foto incorreta')
  expect(transporte).toHaveBeenCalledTimes(1)
})

it('não oferece vídeo quando o contrato central aceita PNG/JPEG', async () => {
  pagina()
  expect(await screen.findByLabelText('Anexar evidência (opcional)')).toHaveAttribute(
    'accept',
    'image/png,image/jpeg',
  )
})

it('permite selecionar o mesmo arquivo em outro envio explícito após receber o anterior', async () => {
  let versao = 3
  const transporte = vi.fn(async () => new Response(JSON.stringify({ version: ++versao })))
  vi.stubGlobal('fetch', transporte)
  const usuario = userEvent.setup()
  pagina()
  const entrada = await screen.findByLabelText('Anexar evidência (opcional)')
  const arquivo = new File(['foto'], 'nova.png', { type: 'image/png' })
  await usuario.upload(entrada, arquivo)
  await screen.findByText('Arquivo selecionado: foto.png, nova.png')
  await usuario.upload(entrada, arquivo)
  await waitFor(() => expect(transporte).toHaveBeenCalledTimes(4))
})

it('reenvia a mesma retirada após perder o ACK sem salvar respostas sobre versão antiga', async () => {
  const transporte = vi
    .fn()
    .mockRejectedValueOnce(new TypeError('ACK perdido'))
    .mockImplementation(async (url: string) =>
      url.endsWith('/remove')
        ? new Response(JSON.stringify({ version: 4 }))
        : new Response(JSON.stringify({ code: 'VERSION_CONFLICT', detail: 'Versão antiga.' }), {
            status: 409,
          }),
    )
  vi.stubGlobal('fetch', transporte)
  const usuario = userEvent.setup()
  pagina()
  await usuario.click(await screen.findByRole('button', { name: 'Remover evidência foto.png' }))
  await usuario.type(screen.getByLabelText('Motivo da remoção de foto.png'), 'Foto incorreta')
  await usuario.click(screen.getByRole('button', { name: 'Confirmar remoção de foto.png' }))
  await screen.findByRole('alert')
  await usuario.click(screen.getByRole('button', { name: 'Confirmar remoção de foto.png' }))
  await waitFor(() => expect(transporte).toHaveBeenCalledTimes(2))
  expect(transporte.mock.calls[1][0]).toBe(transporte.mock.calls[0][0])
  expect(transporte.mock.calls[1][1].body).toBe(transporte.mock.calls[0][1].body)
  await waitFor(() =>
    expect(screen.queryByText('Arquivo selecionado: foto.png')).not.toBeInTheDocument(),
  )
})

it('preserva os nomes individuais dos anexos locais após recarregar e retirar outro arquivo', async () => {
  vi.mocked(execucaoChecklistService.carregar).mockRestore()
  const inicial = await execucaoChecklistService.carregar('demo-1', true)
  const item = inicial.checklist.grupos[0].itens[0].id
  const respostas = { [item]: { condicao: 'CONFORME' as const, observacao: 'Conferido' } }
  const primeiro = await execucaoChecklistService.enviarEvidencia(
    inicial.revisao.id,
    item,
    new File(['a'], 'estado.png', { type: 'image/png' }),
    inicial.revisao.versaoLock,
    respostas,
    true,
  )
  const carregado = await execucaoChecklistService.carregar('demo-1', true)
  const segundo = await execucaoChecklistService.enviarEvidencia(
    inicial.revisao.id,
    item,
    new File(['b'], 'detalhe, lateral.png', { type: 'image/png' }),
    primeiro.versaoLock,
    carregado.respostas,
    true,
  )
  const antes = await execucaoChecklistService.carregar('demo-1', true)
  expect(antes.respostas[item].evidencias).toEqual([
    { id: primeiro.id, nome: 'estado.png' },
    { id: segundo.id, nome: 'detalhe, lateral.png' },
  ])
  await execucaoChecklistService.removerEvidencia(
    inicial.revisao.id,
    primeiro.id,
    segundo.versaoLock,
    'Foto incorreta',
    true,
  )
  const depois = await execucaoChecklistService.carregar('demo-1', true)
  expect(depois.respostas[item].evidenciaIds).toEqual([segundo.id])
  expect(depois.respostas[item].evidenciaNome).toBe('detalhe, lateral.png')
})
