import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import {
  agendaCentral,
  agendaEquipe,
  gerenciarOrdensManutencao,
} from '../../../../app/composicao/agenda'
import { sessaoOperacional } from '../../../../app/composicao/sessao'
import { PaginaInspecoes } from '../../../inspecoes/registros/presentation/pages/InspecoesPagina'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})
it('consulta a agenda central da equipe sem ler ordens nem inspeções locais', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  vi.spyOn(sessaoOperacional, 'atual').mockReturnValue({
    id: 'gestor',
    nome: 'Gestor',
    email: '',
    perfil: 'administrador',
    frenteId: 'frente',
  })
  const listar = vi.spyOn(agendaCentral, 'listar').mockResolvedValue([])
  vi.spyOn(agendaCentral, 'referencias').mockResolvedValue({
    equipamentos: [],
    responsaveis: [{ id: 'tecnico', nome: 'Técnico central' }],
  })
  const ordensLocais = vi.spyOn(gerenciarOrdensManutencao, 'listar').mockReturnValue([])
  const agendaLocal = vi.spyOn(agendaEquipe, 'listar').mockReturnValue([])
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response('[]', {
          headers: {
            'X-Total-Count': '0',
            'X-Limit': '100',
            'X-Offset': '0',
            'X-Has-Next': 'false',
          },
        }),
    ),
  )
  render(
    <MemoryRouter>
      <PaginaInspecoes />
    </MemoryRouter>,
  )
  await waitFor(() => expect(listar).toHaveBeenCalled())
  expect(ordensLocais).not.toHaveBeenCalled()
  expect(agendaLocal).not.toHaveBeenCalled()
  expect(await screen.findByText('Programações do servidor')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Agenda da equipe' })).toBeInTheDocument()
})
