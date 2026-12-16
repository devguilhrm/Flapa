import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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

  const dia = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Recife' }).format(new Date())
  const reserva = {
    id: 'programacao',
    equipamentoId: 'maquina',
    frota: 'FROTA-1',
    equipamento: 'Máquina',
    categoria: 'Trator',
    inspetor: 'Técnico central',
    frente: 'Frente',
    checklist: 'Inspeção',
    duracaoMinutos: 30,
    programadaPara: `${dia}T13:00:00-03:00`,
    situacao: 'PENDENTE' as const,
    central: {
      versao: 1,
      responsavelId: 'tecnico',
      ordemId: null,
      checklistVersionId: 'checklist',
      pedidoCancelamento: null,
    },
  }
  listar.mockResolvedValue([reserva])
  vi.spyOn(agendaCentral, 'referencias').mockResolvedValue({
    equipamentos: [
      {
        id: 'maquina',
        frota: 'FROTA-1',
        categoria: 'Trator',
        fabricante: 'Marca',
        modelo: 'Máquina',
        ativo: true,
      },
    ],
    responsaveis: [{ id: 'tecnico', nome: 'Técnico central' }],
  })
  vi.spyOn(agendaCentral, 'checklists').mockResolvedValue([
    { id: 'checklist', nome: 'Inspeção', categoria: 'Trator', status: 'PUBLICADO' },
  ])
  const atualizado = {
    ...reserva,
    programadaPara: `${dia}T14:00:00-03:00`,
    central: { ...reserva.central, versao: 2 },
  }
  vi.spyOn(agendaCentral, 'reprogramar').mockResolvedValue(atualizado)
  const desfazer = vi.spyOn(agendaCentral, 'desfazerReprogramacao').mockResolvedValue(reserva)
  const usuario = userEvent.setup()
  const quadro = within(screen.getByRole('region', { name: 'Agenda da equipe' }))
  await usuario.click(quadro.getByRole('button', { name: 'Atualizar agenda' }))
  await usuario.click(await quadro.findByRole('button', { name: 'Editar FROTA-1' }))
  await screen.findByRole('option', { name: 'Inspeção' })
  await usuario.type(screen.getByLabelText('Motivo da reprogramação'), 'Revisão de horários')
  await usuario.click(screen.getByRole('button', { name: 'Salvar alterações' }))
  await usuario.click(
    await screen.findByRole('button', { name: 'Desfazer alteração da programação' }),
  )
  expect(desfazer).toHaveBeenCalledWith(
    atualizado,
    expect.objectContaining({ id: reserva.id, central: reserva.central }),
  )
})
