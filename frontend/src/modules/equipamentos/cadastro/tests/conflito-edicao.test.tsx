import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ErroApi } from '../../../../lib/erro-api'
import { useEquipamentos } from '../presentation/hooks/useEquipamentos'

const central = vi.hoisted(() => ({ consultar: vi.fn(), salvar: vi.fn() }))
vi.mock('../../../../app/composicao/equipamentos', () => ({
  cadastroCentralEquipamentos: central,
  cadastroEquipamentos: {},
}))
vi.mock('../../../../app/composicao/sessao', () => ({ modoDemonstracao: () => false }))

const equipamento = {
  id: 'equipamento',
  frota: 'FL-1',
  modelo_id: 'modelo',
  frente_atual_id: 'frente',
  fabricante: 'Fabricante',
  categoria: 'Categoria',
  modelo: 'Modelo',
  frenteAtual: 'Frente',
  ativo: true,
  versao: 1,
}
const referencias = {
  fabricantes: [],
  categorias: [],
  frentes: [],
  modelos: [{ id: 'modelo', nome: 'Modelo' }],
}
beforeEach(() => {
  central.consultar.mockResolvedValue({ equipamentos: [{ ...equipamento }], referencias })
  central.salvar.mockResolvedValue(undefined)
})
afterEach(() => vi.clearAllMocks())

it('mantém a versão-base e os campos digitados quando a lista é atualizada durante a edição', async () => {
  const { result } = renderHook(() => useEquipamentos())
  await waitFor(() => expect(result.current.carregando).toBe(false))
  act(() => result.current.abrirFormulario('equipamento'))
  act(() => result.current.atualizarRascunho('patrimonio', 'EDIÇÃO LOCAL'))
  central.consultar.mockResolvedValue({
    equipamentos: [{ ...equipamento, versao: 2, patrimonio: 'OUTRA SESSÃO' }],
    referencias,
  })
  act(() => result.current.recarregar())
  await waitFor(() => expect(result.current.equipamentos[0].versao).toBe(2))
  central.salvar.mockRejectedValue(new ErroApi(409, 'Equipamento alterado.', 'VERSION_CONFLICT'))
  await act(async () => {
    await result.current.salvarFormulario({
      preventDefault() {},
    } as React.FormEvent<HTMLFormElement>)
  })
  expect(central.salvar).toHaveBeenCalledWith(
    expect.objectContaining({ versao: 1, patrimonio: 'EDIÇÃO LOCAL' }),
  )
  expect(result.current.rascunho.patrimonio).toBe('EDIÇÃO LOCAL')
  expect(result.current.formularioAberto).toBe(true)
})

it('só adota a versão central após escolha explícita e conserva a edição local', async () => {
  const { result } = renderHook(() => useEquipamentos())
  await waitFor(() => expect(result.current.carregando).toBe(false))
  act(() => result.current.abrirFormulario('equipamento'))
  act(() => result.current.atualizarRascunho('patrimonio', 'LOCAL'))
  central.salvar.mockRejectedValueOnce(
    new ErroApi(409, 'Equipamento alterado.', 'VERSION_CONFLICT'),
  )
  central.consultar.mockResolvedValue({
    equipamentos: [{ ...equipamento, versao: 2, patrimonio: 'CENTRAL' }],
    referencias,
  })
  await act(async () => {
    await result.current.salvarFormulario({
      preventDefault() {},
    } as React.FormEvent<HTMLFormElement>)
  })
  expect(result.current.conflitoEdicao?.patrimonio).toBe('CENTRAL')
  expect(result.current.rascunho.versao).toBe(1)
  act(() => result.current.reaplicarEdicao())
  expect(result.current.rascunho.patrimonio).toBe('LOCAL')
  expect(result.current.rascunho.versao).toBe(2)
  await act(async () => {
    await result.current.salvarFormulario({
      preventDefault() {},
    } as React.FormEvent<HTMLFormElement>)
  })
  expect(central.salvar).toHaveBeenLastCalledWith(
    expect.objectContaining({ versao: 2, patrimonio: 'LOCAL' }),
  )
})
