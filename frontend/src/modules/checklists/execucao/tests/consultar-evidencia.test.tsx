import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { execucaoChecklistService } from '../../../../app/composicao/execucao-checklist'
import { configurarAtorApi } from '../../../../lib/api'
import type { DadosExecucaoChecklist } from '../domain/dados'
import { PaginaChecklistInspecao } from '../presentation/pages/ChecklistInspecaoPagina'
const dados: DadosExecucaoChecklist = {
  inspecao: { id: 'os', codigo: 'OS', equipamento: 'FL-1', categoria: 'Trator', inspetor: 'Ana' },
  revisao: { id: 'revisao', numero: 1, status: 'SELADA', versaoLock: 4, podeEditar: false },
  checklist: {
    id: 'checklist',
    nome: 'Pré-uso',
    tipo: '',
    versao: 1,
    grupos: [
      {
        id: 'g',
        titulo: 'Geral',
        itens: [
          {
            id: 'item',
            grupo_id: 'g',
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
      observacao: '',
      evidenciaIds: ['foto'],
      evidenciaNome: 'foto.png',
    },
  },
  pendencias: {},
}
const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3])
let revogar: ReturnType<typeof vi.fn>
beforeEach(() => {
  localStorage.clear()
  vi.spyOn(execucaoChecklistService, 'carregar').mockResolvedValue(structuredClone(dados))
  revogar = vi.fn()
  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL = vi.fn(() => 'blob:foto')
      static revokeObjectURL = revogar
    },
  )
  configurarAtorApi('ator-real')
})
afterEach(() => {
  cleanup()
  configurarAtorApi(null)
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
function pagina() {
  return render(
    <MemoryRouter>
      <PaginaChecklistInspecao inspecaoId="os" central />
    </MemoryRouter>,
  )
}
it('consulta imagem selada com ator, oferece download e revoga a URL ao sair', async () => {
  const fetch = vi.fn(
    async (_url: string, _init: RequestInit) =>
      new Response(png, { headers: { 'Content-Type': 'image/png' } }),
  )
  vi.stubGlobal('fetch', fetch)
  const user = userEvent.setup()
  const tela = pagina()
  await user.click(await screen.findByRole('button', { name: 'Visualizar evidência foto.png' }))
  expect(await screen.findByRole('img', { name: 'Evidência foto.png' })).toHaveAttribute(
    'src',
    'blob:foto',
  )
  expect(screen.getByRole('link', { name: 'Salvar foto.png' })).toHaveAttribute(
    'download',
    'foto.png',
  )
  expect(new Headers(fetch.mock.calls[0][1]?.headers).get('X-Actor-Id')).toBe('ator-real')
  expect(fetch.mock.calls[0][0]).toBe('/api/v1/service-orders/evidence/foto')
  tela.unmount()
  expect(revogar).toHaveBeenCalledWith('blob:foto')
})
it('mostra falha acionável e permite nova consulta sem criar link inválido', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(new Response('temporário', { status: 500 }))
      .mockResolvedValueOnce(new Response(png, { headers: { 'Content-Type': 'image/png' } })),
  )
  const user = userEvent.setup()
  pagina()
  await user.click(await screen.findByRole('button', { name: 'Visualizar evidência foto.png' }))
  expect(await screen.findByRole('alert')).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Salvar foto.png' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Visualizar evidência foto.png' }))
  expect(await screen.findByRole('img', { name: 'Evidência foto.png' })).toBeInTheDocument()
})
it('recusa bytes HTML mesmo se o servidor anunciar imagem PNG', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () => new Response('<html>proxy</html>', { headers: { 'Content-Type': 'image/png' } }),
    ),
  )
  const user = userEvent.setup()
  pagina()
  await user.click(await screen.findByRole('button', { name: 'Visualizar evidência foto.png' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('imagem PNG ou JPEG válida')
  expect(screen.queryByRole('img', { name: 'Evidência foto.png' })).not.toBeInTheDocument()
})

it('cancela consulta ao sair e descarta resultado tardio sem criar URL', async () => {
  let concluir!: (resposta: Response) => void
  const fetch = vi.fn(
    (_url: string, _init: RequestInit) =>
      new Promise<Response>((resolve) => {
        concluir = resolve
      }),
  )
  vi.stubGlobal('fetch', fetch)
  const user = userEvent.setup()
  const tela = pagina()
  await user.click(await screen.findByRole('button', { name: 'Visualizar evidência foto.png' }))
  const sinal = fetch.mock.calls[0][1].signal
  tela.unmount()
  expect(sinal?.aborted).toBe(true)
  await act(async () => {
    concluir(new Response(png, { headers: { 'Content-Type': 'image/png' } }))
  })
  expect(URL.createObjectURL).not.toHaveBeenCalled()
})
