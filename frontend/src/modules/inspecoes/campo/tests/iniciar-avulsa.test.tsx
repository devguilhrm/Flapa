import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { agendaCentral } from '../../../../app/composicao/agenda'
import { PaginaInspecaoCampo } from '../presentation/pages/PaginaInspecaoCampo'
beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal('navigator', {
    ...navigator,
    locks: {
      request: async (
        _chave: string,
        _opcoes: unknown,
        executar: (lock: object) => Promise<unknown>,
      ) => executar({}),
    },
  })
})

afterEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})
function referenciasCentrais() {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  vi.spyOn(agendaCentral, 'referencias').mockResolvedValue({
    equipamentos: [
      {
        id: 'maquina',
        frota: 'FL-REAL',
        categoria: 'Categoria',
        fabricante: 'Fabricante',
        modelo: 'Modelo',
        ativo: true,
        qrToken: 'QR-REAL',
      },
    ],
    responsaveis: [],
  })
  vi.spyOn(agendaCentral, 'checklists').mockResolvedValue([
    { id: 'checklist', nome: 'Checklist real', categoria: 'Categoria', status: 'PUBLICADO' },
  ])
}

it('usa o QR lido pela câmera no catálogo autorizado e fecha a câmera após a leitura', async () => {
  referenciasCentrais()
  const parar = vi.fn()
  const abrirCamera = vi.fn().mockResolvedValue({ getTracks: () => [{ stop: parar }] })
  vi.stubGlobal(
    'BarcodeDetector',
    class {
      detect() {
        return Promise.resolve([{ rawValue: 'QR-REAL' }])
      }
    },
  )
  vi.stubGlobal(
    'navigator',
    Object.assign(Object.create(navigator), {
      mediaDevices: { getUserMedia: abrirCamera },
    }),
  )
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  render(
    <MemoryRouter>
      <PaginaInspecaoCampo />
    </MemoryRouter>,
  )
  const pessoa = userEvent.setup()
  await waitFor(() => expect(screen.getByRole('combobox', { name: 'Equipamento' })).toBeEnabled())
  await pessoa.click(screen.getByRole('button', { name: 'Ler QR com câmera' }))
  await waitFor(() =>
    expect(screen.getByRole('combobox', { name: 'Equipamento' })).toHaveValue('maquina'),
  )
  expect(parar).toHaveBeenCalledOnce()
})

it('filtra modelos homônimos pelo UUID e oferece apenas o checklist do equipamento selecionado', async () => {
  referenciasCentrais()
  const origem = await agendaCentral.referencias()
  const original = {
    ...origem.equipamentos[0],
    fabricanteId: 'f1',
    categoriaId: 'c1',
    modeloId: 'm1',
  }
  vi.mocked(agendaCentral.referencias).mockResolvedValue({
    ...origem,
    equipamentos: [
      original,
      {
        ...original,
        id: 'outra',
        frota: 'FL-OUTRA',
        fabricanteId: 'f2',
        fabricante: 'Outro',
        categoriaId: 'c2',
        categoria: 'Outra categoria',
        modeloId: 'm2',
      },
    ],
  })
  render(
    <MemoryRouter>
      <PaginaInspecaoCampo />
    </MemoryRouter>,
  )
  const pessoa = userEvent.setup()
  const modelos = await screen.findByRole('combobox', { name: 'Modelo' })
  await waitFor(() => expect(modelos).toBeEnabled())
  await pessoa.selectOptions(modelos, 'm2')
  const equipamentos = screen.getByRole('combobox', { name: 'Equipamento' })
  expect(screen.queryByRole('option', { name: /FL-REAL/ })).not.toBeInTheDocument()
  await pessoa.selectOptions(equipamentos, 'outra')
  await waitFor(() =>
    expect(agendaCentral.checklists).toHaveBeenCalledWith(
      'outra',
      'Outra categoria',
      expect.any(AbortSignal),
    ),
  )
})

it('conserva os UUIDs da abertura avulsa após perder a resposta e reabrir a página', async () => {
  referenciasCentrais()
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw new TypeError('ACK perdido')
    }),
  )
  const montagem = render(
    <MemoryRouter initialEntries={['/inspecao-campo']}>
      <PaginaInspecaoCampo />
    </MemoryRouter>,
  )
  const pessoa = userEvent.setup()
  await pessoa.selectOptions(
    await screen.findByRole('combobox', { name: 'Equipamento' }),
    'maquina',
  )
  await pessoa.selectOptions(
    await screen.findByRole('combobox', { name: 'Checklist' }),
    'checklist',
  )
  await pessoa.click(screen.getByRole('button', { name: 'Iniciar inspeção' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Verifique a conexão')
  montagem.unmount()
  render(
    <MemoryRouter initialEntries={['/inspecao-campo']}>
      <PaginaInspecaoCampo />
    </MemoryRouter>,
  )
  await pessoa.click(await screen.findByRole('button', { name: 'Reenviar abertura' }))
  await waitFor(() => expect(vi.mocked(fetch)).toHaveBeenCalledTimes(2))
  const comandos = vi.mocked(fetch).mock.calls.map(([, init]) => JSON.parse(String(init?.body)))
  expect(comandos).toHaveLength(2)
  expect(comandos[0]).toEqual(comandos[1])
  expect(comandos[0]).toMatchObject({ equipmentId: 'maquina', checklistVersionId: 'checklist' })
  expect(comandos[0].id).toMatch(/^[0-9a-f-]{36}$/)
  expect(comandos[0].revisionId).not.toBe(comandos[0].id)
})
