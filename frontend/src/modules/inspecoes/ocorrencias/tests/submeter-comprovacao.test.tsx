import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { tratamentoCentral } from '../../../../app/composicao/ocorrencias'
import { sessaoOperacional } from '../../../../app/composicao/sessao'
import { converterNaoConformidade } from '../infrastructure/api/nao-conformidade'
import { TratamentoCentral } from '../presentation/components/TratamentoCentral'

afterEach(() => vi.restoreAllMocks())
it('submete a foto junto da ação sem anunciar sucesso antes da resposta central', async () => {
  const item = converterNaoConformidade({
    id: 'nc',
    descricao: 'Freio',
    criticidade: 'HIGH',
    situacao: 'ASSIGNED',
    versao: 2,
    responsavel_id: 'executor',
    prazo_conclusao_em: null,
    cycleId: null,
    orderId: 'os',
    equipmentId: 'equipamento',
    fleetNumber: 'FL-01',
    equipmentName: 'Trator',
    itemDescription: 'Freio',
    componentName: 'Vedação',
    defectTypeName: 'Vazamento',
    responsibleName: 'Ana',
    actionDescription: null,
    executorId: null,
  })
  vi.spyOn(sessaoOperacional, 'atual').mockReturnValue({
    id: 'executor',
    nome: 'Ana',
    email: '',
    perfil: 'tecnico',
    frenteId: 'frente',
  })
  vi.spyOn(tratamentoCentral, 'obter').mockResolvedValue(item)
  vi.spyOn(tratamentoCentral, 'responsaveis').mockResolvedValue([])
  const submeter = vi
    .spyOn(tratamentoCentral, 'submeter')
    .mockRejectedValue(new Error('Falha de envio; consulte o estado central.'))
  render(
    <MemoryRouter>
      <TratamentoCentral id="nc" aoAtualizar={vi.fn()} />
    </MemoryRouter>,
  )
  const usuario = userEvent.setup()
  const file = new File(['image'], 'correction.png', { type: 'image/png' })
  await usuario.upload(await screen.findByLabelText('Foto da correção'), file)
  await usuario.type(screen.getByLabelText('Ação corretiva'), 'Troca da vedação')
  fireEvent.change(screen.getByLabelText('Início da intervenção (Recife)'), {
    target: { value: '2026-01-01T10:00' },
  })
  await usuario.click(screen.getByRole('button', { name: 'Submeter correção' }))
  await waitFor(() =>
    expect(submeter).toHaveBeenCalledWith(
      'nc',
      2,
      'Troca da vedação',
      '2026-01-01T13:00:00.000Z',
      '',
      file,
    ),
  )
  expect(await screen.findByRole('alert')).toHaveTextContent('Falha de envio')
  expect(screen.getByLabelText('Ação corretiva')).toHaveValue('Troca da vedação')
})

vi.mock('../../../equipamentos/api/presentation/DecisaoLiberacao', () => ({
  DecisaoLiberacao: () => null,
}))
