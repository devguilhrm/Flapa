import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { AcoesCadastroEquipamento } from '../presentation/components/AcoesCadastroEquipamento'

it('exige motivo e preserva destino e motivo quando a transferência falha', async () => {
  const alterar = vi.fn().mockResolvedValue(false)
  render(
    <AcoesCadastroEquipamento
      equipamento={{
        id: 'maquina',
        frota: 'FL-1',
        modelo: 'Modelo',
        fabricante: 'Fabricante',
        categoria: 'Categoria',
        ativo: true,
        frente_atual_id: 'norte',
      }}
      frentes={[
        { id: 'norte', nome: 'Norte' },
        { id: 'sul', nome: 'Sul' },
      ]}
      salvando={false}
      aoAlterar={alterar}
    />,
  )
  const usuario = userEvent.setup()
  await usuario.selectOptions(screen.getByLabelText('Frente de destino'), 'sul')
  expect(screen.getByRole('button', { name: 'Transferir equipamento' })).toBeDisabled()
  await usuario.type(screen.getByLabelText('Motivo da transferência'), 'Nova operação')
  await usuario.click(screen.getByRole('button', { name: 'Transferir equipamento' }))
  expect(alterar).toHaveBeenCalledWith('transferencia', 'Nova operação', 'sul')
  expect(await screen.findByRole('alert')).toHaveTextContent('não confirmada')
  expect(screen.getByLabelText('Motivo da transferência')).toHaveValue('Nova operação')
  expect(screen.getByLabelText('Frente de destino')).toHaveValue('sul')
})
