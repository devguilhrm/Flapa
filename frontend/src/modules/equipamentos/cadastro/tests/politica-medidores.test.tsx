import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { CadastrosReferenciasFrota } from '../presentation/components/CadastrosReferenciasFrota'

afterEach(() => vi.unstubAllGlobals())

it('carrega a política do modelo e reenvia o mesmo comando se perder o ACK', async () => {
  const transporte = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ id: null, version: 0, hourMeter: 'UNCONFIGURED', odometer: 'UNCONFIGURED' }),
    )
    .mockRejectedValueOnce(new TypeError('ACK perdido'))
    .mockResolvedValueOnce(
      Response.json({
        id: 'politica',
        version: 1,
        hourMeter: 'REQUIRED',
        odometer: 'NOT_APPLICABLE',
      }),
    )
  vi.stubGlobal('fetch', transporte)
  render(
    <CadastrosReferenciasFrota
      referencias={{
        modelos: [{ id: 'modelo', nome: 'Escavadeira' }],
        categorias: [],
        fabricantes: [],
        frentes: [],
      }}
      aoSalvar={() => {}}
    />,
  )
  const pessoa = userEvent.setup()
  await pessoa.click(screen.getByText('Gerenciar fabricantes, categorias e modelos'))
  await pessoa.selectOptions(screen.getByLabelText('Modelo para configurar medidores'), 'modelo')
  await pessoa.selectOptions(await screen.findByLabelText('Horímetro do modelo'), 'REQUIRED')
  await pessoa.selectOptions(screen.getByLabelText('Hodômetro do modelo'), 'NOT_APPLICABLE')
  await pessoa.type(screen.getByLabelText('Motivo da configuração'), 'Manual do modelo')
  await pessoa.click(screen.getByRole('button', { name: 'Salvar configuração de medidores' }))
  await screen.findByRole('alert')
  await pessoa.click(screen.getByRole('button', { name: 'Reenviar configuração' }))
  expect(await screen.findByText('Configuração de medidores confirmada.')).toBeVisible()
  expect(transporte.mock.calls[0][0]).toContain('catalog/models/modelo/meter-policy')
  expect(transporte.mock.calls[1][1].body).toBe(transporte.mock.calls[2][1].body)
  expect(JSON.parse(transporte.mock.calls[1][1].body)).toMatchObject({
    expectedVersion: 0,
    hourMeter: 'REQUIRED',
    odometer: 'NOT_APPLICABLE',
    reason: 'Manual do modelo',
  })
})
