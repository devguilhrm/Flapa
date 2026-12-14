import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { agendaCentral } from '../../../../app/composicao/agenda'
import { PaginaInspecaoCampo } from '../presentation/pages/PaginaInspecaoCampo'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})
it('seleciona equipamento real e conserva os UUIDs da abertura avulsa depois de perder a resposta', async () => {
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
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw new TypeError('ACK perdido')
    }),
  )
  render(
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
  await pessoa.click(screen.getByRole('button', { name: 'Reenviar abertura' }))
  const comandos = vi.mocked(fetch).mock.calls.map(([, init]) => JSON.parse(String(init?.body)))
  expect(comandos).toHaveLength(2)
  expect(comandos[0]).toEqual(comandos[1])
  expect(comandos[0]).toMatchObject({ equipmentId: 'maquina', checklistVersionId: 'checklist' })
  expect(comandos[0].id).toMatch(/^[0-9a-f-]{36}$/)
  expect(comandos[0].revisionId).not.toBe(comandos[0].id)
})
