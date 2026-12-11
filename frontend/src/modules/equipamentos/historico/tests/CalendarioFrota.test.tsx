import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as composicao from '../../../../app/composicao/indicadores'
import { filtrosVazios } from '../../cadastro/domain/filtros'
import { criarConsultaHistoricoFrota } from '../application/consultar'
import { CalendarioFrota } from '../presentation/components/CalendarioFrota'

afterEach(() => vi.restoreAllMocks())

describe('calendário da frota', () => {
  it('alterna mês, semana e ano e consulta eventos de um dia por teclado', async () => {
    const consultar = criarConsultaHistoricoFrota({
      listar: () => ({
        oficinaDisponivel: false,
        avisos: [],
        eventos: [
          {
            id: 'inclusao',
            tipo: 'adicionado',
            inicio: '2026-12-07T13:00:00Z',
            titulo: 'Equipamento adicionado',
            descricao: 'Volvo VM',
            exemplo: false,
            equipamento: {
              id: '1',
              frota: 'FL-001',
              fabricante: 'Volvo',
              modelo: 'VM',
              categoria: 'Caminhão',
              ativo: true,
            },
          },
        ],
      }),
    })
    vi.spyOn(composicao, 'consultarHistoricoFrota').mockImplementation(consultar)
    const user = userEvent.setup()
    render(
      <CalendarioFrota
        filtros={{ ...filtrosVazios, inicio: '2026-12-01', fim: '2026-12-31' }}
        busca=""
        aoMudarPeriodo={() => {}}
      />,
    )
    const dia = screen.getByRole('button', { name: '7 de dezembro de 2026, 1 eventos' })
    dia.focus()
    await user.keyboard('{Enter}')
    expect(
      within(screen.getByRole('region', { name: 'Eventos do dia' })).getByText(
        'FL-001 · Equipamento adicionado',
      ),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Aguardando integração')).toHaveLength(2)
    const modos = screen.getByRole('group', { name: 'Visualização do calendário' })
    await user.click(within(modos).getByRole('button', { name: 'Semana' }))
    expect(within(modos).getByRole('button', { name: 'Semana' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await user.click(within(modos).getByRole('button', { name: 'Ano' }))
    expect(screen.getByRole('region', { name: 'janeiro de 2026' })).toBeInTheDocument()
    await user.click(
      within(screen.getByRole('region', { name: 'dezembro de 2026' })).getByRole('button', {
        name: 'dezembro de 2026',
      }),
    )
    expect(within(modos).getByRole('button', { name: 'Mês' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Próximo período' }))
    expect(screen.getByRole('heading', { name: 'janeiro de 2027' })).toBeInTheDocument()
  })
})
