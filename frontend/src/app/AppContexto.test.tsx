import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import App from './App'
import { execucaoChecklistService } from './composicao/execucao-checklist'
import { preferenciaModoChecklist } from './composicao/checklists'
import { TemaProvider } from './ThemeProvider'

function montar(caminho: string) {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  return render(
    <MemoryRouter
      initialEntries={[caminho]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <TemaProvider>
        <App />
      </TemaProvider>
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  sessionStorage.clear()
  localStorage.clear()
})

it('usa o ator e a frente ativos no shell e na saudação após trocar de contexto', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url.endsWith('/mvp/directory')) {
        return Response.json({
          users: [
            {
              id: 'gestora',
              name: 'Ana Lima',
              role: 'administrador',
              workFronts: [{ id: 'norte', code: 'N', name: 'Mina Norte Central' }],
            },
            {
              id: 'gestor',
              name: 'Bruno Melo',
              role: 'administrador',
              workFronts: [{ id: 'sul', code: 'S', name: 'Mina Sul Central' }],
            },
          ],
        })
      }
      return Response.json([])
    }),
  )
  montar('/')
  const user = userEvent.setup()

  async function selecionar(ator: string, frente: string) {
    await screen.findByRole('option', { name: /Ana Lima/ })
    await user.selectOptions(screen.getByLabelText('Usuário'), ator)
    await user.selectOptions(screen.getByLabelText('Frente'), frente)
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
  }

  await selecionar('gestora', 'norte')
  expect(await screen.findByText('Olá, Ana Lima!', {}, { timeout: 10000 })).toBeInTheDocument()
  expect(
    within(screen.getByRole('banner', { name: 'Barra da aplicação' })).getByText(
      'Mina Norte Central',
    ),
  ).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Sair' }))

  await selecionar('gestor', 'sul')
  expect(await screen.findByText('Olá, Bruno Melo!', {}, { timeout: 10000 })).toBeInTheDocument()
  expect(
    within(screen.getByRole('banner', { name: 'Barra da aplicação' })).getByText(
      'Mina Sul Central',
    ),
  ).toBeInTheDocument()
  expect(screen.queryByText('Ana Lima', { exact: true })).not.toBeInTheDocument()
  expect(screen.queryByText('Mina Norte Central')).not.toBeInTheDocument()
}, 30000)

it('preserva a causa da falha de restauração e permite consultar novamente', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  sessionStorage.setItem(
    'flapa:ator-operacional:v1',
    JSON.stringify({ usuarioId: 'ana', frenteId: 'norte' }),
  )
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
  montar('/equipamentos')
  expect(await screen.findByRole('alert')).toHaveTextContent('Verifique a conexão')
  expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeEnabled()
})

it('abre o UUID operacional na API mesmo com a preferência demonstrativa local', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  sessionStorage.setItem(
    'flapa:ator-operacional:v1',
    JSON.stringify({ usuarioId: 'tec', frenteId: 'frente' }),
  )
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      Response.json({
        users: [
          {
            id: 'tec',
            name: 'Técnico',
            role: 'tecnico',
            workFronts: [{ id: 'frente', code: 'F', name: 'Frente' }],
          },
        ],
      }),
    ),
  )
  vi.spyOn(preferenciaModoChecklist, 'carregar').mockReturnValue(true)
  const carregar = vi.spyOn(execucaoChecklistService, 'carregar').mockResolvedValue({
    inspecao: {
      id: 'os-real',
      codigo: 'OS',
      equipamento: 'FL-1',
      categoria: 'Trator',
      inspetor: 'Técnico',
    },
    revisao: { id: 'rev-real', numero: 1, status: 'RASCUNHO', versaoLock: 1, podeEditar: true },
    checklist: { id: 'lista', nome: 'Checklist central', tipo: '', versao: 1, grupos: [] },
    respostas: {},
    pendencias: {},
  })
  montar('/inspecoes/os-real/checklist')
  await waitFor(() => expect(carregar).toHaveBeenCalledWith('os-real', false), { timeout: 10000 })
}, 15000)
