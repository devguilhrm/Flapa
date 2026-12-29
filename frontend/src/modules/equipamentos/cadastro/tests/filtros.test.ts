import { describe, expect, it } from 'vitest'
import { consultarEquipamentos } from '../application/consultar'
import type { Equipamento } from '../domain/dados'
import {
  contarFiltros,
  filtrarEquipamentos,
  filtrosVazios,
  obterOpcoesFiltros,
  setorNaoInformado,
  validarPeriodoEventos,
  type FiltrosEquipamentos,
} from '../domain/filtros'

const frota: Equipamento[] = [
  {
    id: '1',
    frota: 'FL-001',
    fabricante: 'Volvo',
    modelo: 'VM',
    categoria: 'Caminhão',
    patrimonio: 'PAT-01',
    placa: 'ABC-1234',
    frenteAtual: 'Norte',
    ativo: true,
  },
  {
    id: '2',
    frota: 'FL-002',
    fabricante: 'Cat',
    modelo: '320',
    categoria: 'Escavadeira',
    patrimonio: 'PAT-02',
    placa: 'DEF5G67',
    frenteAtual: 'Sul',
    ativo: false,
  },
  {
    id: '3',
    frota: 'FL-003',
    fabricante: 'Volvo',
    modelo: 'VM',
    categoria: 'Caminhão',
    ativo: true,
  },
]

describe('filtros combinados da frota', () => {
  it.each<[Partial<FiltrosEquipamentos>, string[]]>([
    [{ frota: 'FL-002' }, ['2']],
    [{ placa: 'abc1234' }, ['1']],
    [{ finalPlaca: '7' }, ['2']],
    [{ patrimonio: 'PAT-01' }, ['1']],
    [{ modelo: 'VM' }, ['1', '3']],
    [{ fabricante: 'Volvo' }, ['1', '3']],
    [{ categoria: 'Escavadeira' }, ['2']],
    [{ setor: 'Norte' }, ['1']],
    [{ situacao: 'inativos' }, ['2']],
    [{ setor: setorNaoInformado }, ['3']],
  ])('filtra %j', (criterios, ids) => {
    expect(
      filtrarEquipamentos(frota, { ...filtrosVazios, ...criterios }).map((item) => item.id),
    ).toEqual(ids)
  })

  it('combina critérios com busca sem afetar o total nem a lista original', () => {
    expect(
      consultarEquipamentos(frota, 'volvo', {
        ...filtrosVazios,
        modelo: 'VM',
        setor: 'Norte',
        situacao: 'ativos',
      }).map((item) => item.id),
    ).toEqual(['1'])
    expect(
      filtrarEquipamentos(frota, { ...filtrosVazios, frota: 'FL-001', finalPlaca: '7' }),
    ).toEqual([])
    expect(frota).toHaveLength(3)
  })

  it('oferece opções únicas e preserva período como um critério de calendário', () => {
    expect(obterOpcoesFiltros(frota)).toMatchObject({
      modelo: ['320', 'VM'],
      finalPlaca: ['4', '7'],
      temSemSetor: true,
    })
    expect(
      contarFiltros({ ...filtrosVazios, inicio: '2026-12-01', fim: '2026-12-31', modelo: 'VM' }),
    ).toBe(2)
    expect(
      filtrarEquipamentos(frota, { ...filtrosVazios, inicio: '2026-12-01', fim: '2026-12-31' }),
    ).toHaveLength(3)
  })

  it('valida limites e datas inexistentes', () => {
    expect(validarPeriodoEventos('2026-02-30', '')).not.toBe('')
    expect(validarPeriodoEventos('2026-12-10', '2026-12-01')).not.toBe('')
    expect(validarPeriodoEventos('2026-12-01', '2026-12-01')).toBe('')
    expect(validarPeriodoEventos('', '2026-12-01')).toBe('')
  })
})
