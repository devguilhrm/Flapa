import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { agendaCentral } from '../../../../app/composicao/agenda'
import { FormularioAgendamento } from '../presentation/components/FormularioAgendamento'
import { diaAgenda, type Agendamento } from '../domain/dados'
import { converterProgramacao, type ProgramacaoDto } from '../infrastructure/api/programacao'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

it.each([undefined, 'nc-id'])(
  'agenda por UUID e espera o recebimento (origem %s)',
  async (ncId) => {
    vi.stubEnv('VITE_DATA_MODE', 'api')
    const dia = diaAgenda(new Date(Date.now() + 86400000))
    vi.spyOn(agendaCentral, 'referencias').mockResolvedValue({
      equipamentos: [
        {
          id: 'equipamento-id',
          frota: 'FL-REAL',
          categoria: 'Escavadeira',
          fabricante: 'Fabricante real',
          modelo: 'Modelo real',
          frenteAtual: 'Frente real',
          ativo: true,
        },
      ],
      responsaveis: [{ id: 'tecnico-id', nome: 'Técnico real' }],
    })
    vi.spyOn(agendaCentral, 'checklists').mockResolvedValue([
      { id: 'versao-id', nome: 'Pré-uso v1', categoria: 'Escavadeira', status: 'PUBLICADO' },
    ])
    let confirmar!: (item: Agendamento) => void
    const reservar = vi.spyOn(agendaCentral, 'reservar').mockImplementation(
      () =>
        new Promise((resolve) => {
          confirmar = resolve
        }),
    )
    const aoSalvar = vi.fn()
    render(
      <FormularioAgendamento
        equipamentos={[]}
        modelos={[]}
        dia={dia}
        equipamentoInicial={ncId ? 'equipamento-id' : undefined}
        naoConformidadeId={ncId}
        aoSalvar={aoSalvar}
        aoCancelar={vi.fn()}
      />,
    )
    const usuario = userEvent.setup()
    await screen.findByRole('option', { name: 'FL-REAL · Fabricante real Modelo real' })
    if (!ncId) await usuario.selectOptions(screen.getByLabelText('Equipamento'), 'equipamento-id')
    await screen.findByRole('option', { name: 'Pré-uso v1' })
    await usuario.selectOptions(screen.getByLabelText('Checklist'), 'versao-id')
    await usuario.selectOptions(screen.getByLabelText('Inspetor'), 'tecnico-id')
    await usuario.type(screen.getByLabelText('Operador'), 'Operador real')
    fireEvent.change(screen.getByLabelText('Data'), { target: { value: dia } })
    fireEvent.change(screen.getByLabelText('Horário'), { target: { value: '10:00' } })
    await usuario.click(screen.getByRole('button', { name: 'Salvar agendamento' }))
    await waitFor(() =>
      expect(reservar).toHaveBeenCalledWith(
        expect.objectContaining({
          equipamentoId: 'equipamento-id',
          responsavelId: 'tecnico-id',
          ...(ncId ? { nonconformityId: ncId } : {}),
          checklistVersionId: 'versao-id',
          operador: 'Operador real',
          inicio: `${dia}T13:00:00.000Z`,
          fim: `${dia}T13:30:00.000Z`,
        }),
      ),
    )
    if (ncId) expect(screen.getByLabelText('Equipamento')).toBeDisabled()
    expect(aoSalvar).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Salvando agendamento…' })).toBeDisabled()

    const resultado: Agendamento = {
      id: 'programacao-central',
      equipamentoId: 'equipamento-id',
      frota: 'FL-REAL',
      categoria: 'Escavadeira',
      equipamento: 'Modelo real',
      inspetor: 'Técnico real',
      frente: 'Frente real',
      checklist: 'Pré-uso v1',
      duracaoMinutos: 30,
      programadaPara: `${dia}T13:00:00Z`,
      situacao: 'PENDENTE',
    }
    await act(async () => confirmar(resultado))
    expect(aoSalvar).toHaveBeenCalledWith(resultado)
  },
)

it('preserva a origem da NC na representação consultada após recarga', () => {
  const item: ProgramacaoDto = {
    id: 'reserva',
    equipmentId: 'maquina',
    responsibleId: 'ana',
    workFrontId: 'frente',
    startsAt: '2026-12-16T13:00:00Z',
    endsAt: '2026-12-16T14:00:00Z',
    status: 'RESERVED',
    version: 2,
    orderId: null,
    cancellationRequest: null,
    context: {
      fleetNumber: 'FL-17',
      equipmentName: 'Máquina',
      categoryName: 'Trator',
      responsibleName: 'Ana',
      workFrontName: 'Frente A',
      checklistVersionId: 'versao',
      checklistName: 'Pré-uso',
      operator: '',
      nonconformityId: 'nc-id',
      reportId: null,
    },
  }
  expect(converterProgramacao(item).central).toMatchObject({ naoConformidadeId: 'nc-id' })
})

it('retoma os UUIDs da programação e envia os novos dados com o motivo informado', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  const dia = diaAgenda(new Date(Date.now() + 86400000))
  const equipamento = {
    id: 'maquina',
    frota: 'FL-17',
    categoria: 'Trator',
    fabricante: 'Fabricante',
    modelo: 'Modelo',
    ativo: true,
  }
  const original: Agendamento = {
    id: 'reserva',
    equipamentoId: equipamento.id,
    frota: equipamento.frota,
    categoria: equipamento.categoria,
    equipamento: equipamento.modelo,
    frente: 'Frente A',
    inspetor: 'Ana',
    operador: 'João',
    checklist: 'Pré-uso',
    situacao: 'PENDENTE',
    duracaoMinutos: 60,
    programadaPara: dia + 'T13:00:00.000Z',
    central: {
      versao: 3,
      responsavelId: 'ana',
      checklistVersionId: 'versao1',
      ordemId: null,
      pedidoCancelamento: null,
    },
  }
  vi.spyOn(agendaCentral, 'referencias').mockResolvedValue({
    equipamentos: [equipamento, { ...equipamento, id: 'reserva-tecnica', frota: 'FL-18' }],
    responsaveis: [{ id: 'ana', nome: 'Ana' }],
  })
  vi.spyOn(agendaCentral, 'checklists').mockResolvedValue([
    { id: 'versao1', nome: 'Pré-uso · v1', categoria: 'Trator', status: 'PUBLICADO' },
    { id: 'versao2', nome: 'Pré-uso · v2', categoria: 'Trator', status: 'PUBLICADO' },
  ])
  const reprogramar = vi.spyOn(agendaCentral, 'reprogramar').mockResolvedValue(original)
  render(
    <FormularioAgendamento
      equipamentos={[]}
      modelos={[]}
      edicao={original}
      dia={dia}
      aoSalvar={vi.fn()}
      aoCancelar={vi.fn()}
    />,
  )
  await screen.findByRole('option', { name: 'Pré-uso · v1' })
  expect(screen.getByLabelText('Checklist')).toHaveValue('versao1')
  expect(screen.getByLabelText('Inspetor')).toHaveValue('ana')
  const usuario = userEvent.setup()
  await usuario.selectOptions(screen.getByLabelText('Equipamento'), 'reserva-tecnica')
  await screen.findByRole('option', { name: 'Pré-uso · v2' })
  await usuario.selectOptions(screen.getByLabelText('Checklist'), 'versao2')
  await usuario.clear(screen.getByLabelText('Operador'))
  await usuario.type(screen.getByLabelText('Operador'), 'Luís')
  await usuario.type(screen.getByLabelText('Motivo da reprogramação'), 'Troca de equipamento')
  fireEvent.submit(screen.getByRole('form', { name: 'Editar inspeção agendada' }))
  await waitFor(() =>
    expect(reprogramar).toHaveBeenCalledWith(original, {
      equipamentoId: 'reserva-tecnica',
      responsavelId: 'ana',
      checklistVersionId: 'versao2',
      inicio: dia + 'T13:00:00.000Z',
      fim: dia + 'T14:00:00.000Z',
      operador: 'Luís',
      motivo: 'Troca de equipamento',
    }),
  )
})
