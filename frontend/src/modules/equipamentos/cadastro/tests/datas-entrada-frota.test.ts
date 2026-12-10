import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Equipamento } from '../domain/dados'
import { preencherDatasEntradaFrota } from '../infrastructure/datas-entrada-frota'
import { repositorioEquipamentosLocal } from '../infrastructure/repositorio-local'

const equipamento: Equipamento = {
  id: '1',
  frota: 'FL-001',
  fabricante: 'Volvo',
  modelo: 'VM',
  categoria: 'Caminhão',
  ativo: true,
}

beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

describe('datas demonstrativas de entrada na frota', () => {
  it('inclui o primeiro e o último dia autorizados sem alterar a data real de criação', () => {
    expect(
      preencherDatasEntradaFrota(
        [{ ...equipamento, criadoEm: '2026-12-07T12:00:00Z' }],
        () => 0,
      )[0],
    ).toMatchObject({
      entradaFrotaEm: '2025-06-01',
      entradaFrotaDemonstrativa: true,
      criadoEm: '2026-12-07T12:00:00Z',
    })
    expect(preencherDatasEntradaFrota([equipamento], () => 0.999999)[0].entradaFrotaEm).toBe(
      '2026-06-01',
    )
    expect(equipamento.entradaFrotaEm).toBeUndefined()
  })

  it('preserva datas conhecidas e sua origem', () => {
    const conhecido = {
      ...equipamento,
      entradaFrotaEm: '2024-01-10',
      entradaFrotaDemonstrativa: false,
    }
    expect(preencherDatasEntradaFrota([conhecido], () => 0.5)[0]).toBe(conhecido)
  })

  it('persiste uma vez e não atribui datas a cadastros futuros', () => {
    localStorage.setItem('flapa-equipamentos-v1', JSON.stringify([equipamento]))
    const sortear = vi.spyOn(Math, 'random').mockReturnValue(0.25)
    const [primeiro] = repositorioEquipamentosLocal.listar()
    expect(
      primeiro.entradaFrotaEm! >= '2025-06-01' && primeiro.entradaFrotaEm! <= '2026-06-01',
    ).toBe(true)
    expect(repositorioEquipamentosLocal.listar()[0]).toEqual(primeiro)
    expect(sortear).toHaveBeenCalledTimes(1)
    repositorioEquipamentosLocal.salvar([
      { ...primeiro, modelo: 'VM atualizado' },
      { ...equipamento, id: '2', frota: 'FL-002' },
    ])
    expect(repositorioEquipamentosLocal.listar()[0].entradaFrotaEm).toBe(primeiro.entradaFrotaEm)
    expect(repositorioEquipamentosLocal.listar()[1].entradaFrotaEm).toBeUndefined()
  })
})
