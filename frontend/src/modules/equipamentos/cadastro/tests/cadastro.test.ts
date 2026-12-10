import { afterEach, describe, it, expect } from 'vitest'
import { servicoEquipamentos } from '../../../../services/equipamentos/cadastro'
import type { Equipamento } from '../domain/dados'

const equipamentoTeste: Equipamento = {
  id: 'teste-001',
  frota: 'TESTE-001',
  patrimonio: 'PAT-TESTE-001',
  placa: 'TST1A23',
  numeroSerie: 'SERIE-TESTE-001',
  fabricante: 'Fabricante Teste',
  modelo: 'Modelo Teste',
  categoria: 'Escavadeira',
  frenteAtual: 'Frente de Teste',
  ativo: true,
}

afterEach(() => {
  servicoEquipamentos.excluir(equipamentoTeste.id)
})

describe('servicoEquipamentos', () => {
  it('deve listar os equipamentos sem expor a coleção interna', () => {
    const primeiraLista = servicoEquipamentos.listar()
    const segundaLista = servicoEquipamentos.listar()

    expect(primeiraLista).toEqual(segundaLista)
    expect(primeiraLista).not.toBe(segundaLista)
  })

  it('deve cadastrar um equipamento', () => {
    servicoEquipamentos.cadastrar(equipamentoTeste)

    const resultado = servicoEquipamentos.buscarPorId('teste-001')

    expect(resultado).toEqual(equipamentoTeste)

    servicoEquipamentos.excluir('teste-001')
  })

  it('deve buscar um equipamento pelo ID', () => {
    servicoEquipamentos.cadastrar(equipamentoTeste)

    const resultado = servicoEquipamentos.buscarPorId('teste-001')

    expect(resultado?.frota).toBe('TESTE-001')

    servicoEquipamentos.excluir('teste-001')
  })

  it('deve retornar undefined para um ID inexistente', () => {
    const resultado = servicoEquipamentos.buscarPorId('id-inexistente')

    expect(resultado).toBeUndefined()
  })

  it('deve pesquisar equipamentos pela frota', () => {
    servicoEquipamentos.cadastrar(equipamentoTeste)

    const resultado = servicoEquipamentos.buscar('TESTE-001')

    expect(resultado).toContainEqual(equipamentoTeste)

    servicoEquipamentos.excluir('teste-001')
  })

  it.each([
    'pat-teste-001',
    'tst1a23',
    'serie-teste-001',
    'fabricante teste',
    'modelo teste',
    'escavadeira',
    'frente de teste',
  ])('deve pesquisar pelo termo "%s" ignorando caixa e espaços', (termo) => {
    servicoEquipamentos.cadastrar(equipamentoTeste)

    expect(servicoEquipamentos.buscar(`  ${termo}  `)).toContainEqual(equipamentoTeste)
  })

  it('deve atualizar os dados de um equipamento', () => {
    servicoEquipamentos.cadastrar(equipamentoTeste)

    const resultado = servicoEquipamentos.atualizar('teste-001', { modelo: 'Modelo Atualizado' })

    expect(resultado).toBe(true)
    expect(servicoEquipamentos.buscarPorId('teste-001')?.modelo).toBe('Modelo Atualizado')

    servicoEquipamentos.excluir('teste-001')
  })

  it('deve retornar false ao atualizar um ID inexistente', () => {
    const resultado = servicoEquipamentos.atualizar('id-inexistente', { modelo: 'Novo Modelo' })

    expect(resultado).toBe(false)
  })

  it('deve alterar a situação do equipamento', () => {
    servicoEquipamentos.cadastrar(equipamentoTeste)

    const resultado = servicoEquipamentos.alterarSituacao('teste-001', false)

    expect(resultado).toBe(true)
    expect(servicoEquipamentos.buscarPorId('teste-001')?.ativo).toBe(false)

    servicoEquipamentos.excluir('teste-001')
  })

  it('deve retornar false ao alterar a situação de um ID inexistente', () => {
    expect(servicoEquipamentos.alterarSituacao('id-inexistente', false)).toBe(false)
  })

  it('deve excluir um equipamento', () => {
    servicoEquipamentos.cadastrar(equipamentoTeste)

    const resultado = servicoEquipamentos.excluir('teste-001')

    expect(resultado).toBe(true)
    expect(servicoEquipamentos.buscarPorId('teste-001')).toBeUndefined()
  })

  it('deve retornar false ao excluir um ID inexistente', () => {
    const resultado = servicoEquipamentos.excluir('id-inexistente')

    expect(resultado).toBe(false)
  })
})
