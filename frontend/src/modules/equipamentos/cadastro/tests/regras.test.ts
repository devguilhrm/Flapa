import { describe, expect, it } from 'vitest'
import type { Equipamento } from '../domain/dados'
import { validarEquipamento } from '../domain/regras'

const equipamentoBase: Equipamento = {
  id: '1',
  frota: 'FL-001',
  patrimonio: 'PAT-001',
  placa: 'ABC1D23',
  numeroSerie: 'CAT320GC001',
  fabricante: 'Caterpillar',
  modelo: '320 GC',
  categoria: 'Escavadeira',
  frenteAtual: 'Frente Norte',
  ativo: true,
}

describe('validarEquipamento', () => {
  it('deve aceitar um equipamento sem duplicidade', () => {
    const resultado = validarEquipamento(equipamentoBase, [])

    expect(resultado).toBeNull()
  })

  it('deve impedir o cadastro de uma frota duplicada', () => {
    const outroEquipamento = {
      ...equipamentoBase,
      id: '2',
      frota: 'FL-001',
    }

    const resultado = validarEquipamento(equipamentoBase, [outroEquipamento])

    expect(resultado).toBe('Já existe um equipamento com esse número de frota.')
  })

  it('deve identificar frota duplicada ignorando maiúsculas e minúsculas', () => {
    const outroEquipamento = {
      ...equipamentoBase,
      id: '2',
      frota: 'fl-001',
    }

    const resultado = validarEquipamento(equipamentoBase, [outroEquipamento])

    expect(resultado).toBe('Já existe um equipamento com esse número de frota.')
  })

  it('deve impedir o cadastro de uma placa duplicada', () => {
    const outroEquipamento = {
      ...equipamentoBase,
      id: '2',
      frota: 'FL-002',
      placa: 'ABC1D23',
    }

    const resultado = validarEquipamento(equipamentoBase, [outroEquipamento])

    expect(resultado).toBe('Essa placa já está cadastrada.')
  })

  it('deve permitir placa não informada', () => {
    const equipamento = {
      ...equipamentoBase,
      placa: '',
    }

    const resultado = validarEquipamento(equipamento, [])

    expect(resultado).toBeNull()
  })

  it('deve permitir editar o próprio equipamento sem acusar duplicidade', () => {
    const resultado = validarEquipamento(equipamentoBase, [equipamentoBase])

    expect(resultado).toBeNull()
  })

  it('deve identificar frota duplicada ignorando espaços no candidato', () => {
    const candidato = {
      ...equipamentoBase,
      id: '2',
      frota: '  fl-001  ',
    }

    expect(validarEquipamento(candidato, [equipamentoBase])).toMatch(/frota/i)
  })

  it('deve identificar placa duplicada ignorando espaços e caixa', () => {
    const candidato = {
      ...equipamentoBase,
      id: '2',
      frota: 'FL-002',
      placa: ' abc1d23 ',
    }

    expect(validarEquipamento(candidato, [equipamentoBase])).toMatch(/placa/i)
  })
})
