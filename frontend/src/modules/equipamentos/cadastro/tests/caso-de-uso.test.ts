import { describe, expect, it, vi } from 'vitest'
import { criarCadastroEquipamentos } from '../application/cadastro'
import type { Equipamento } from '../domain/dados'

const base: Equipamento = {
  id: '1',
  frota: 'FL-001',
  fabricante: 'Volvo',
  modelo: 'VM',
  categoria: 'Caminhão',
  ativo: true,
}

function montar(iniciais: Equipamento[] = [base]) {
  let armazenados = iniciais.map((item) => ({ ...item }))
  const registrar = vi.fn()
  const cadastro = criarCadastroEquipamentos(
    {
      listar: () => armazenados.map((item) => ({ ...item })),
      salvar: (itens) => {
        armazenados = itens.map((item) => ({ ...item }))
      },
    },
    registrar,
    () => 'novo',
  )
  return { cadastro, registrar, ler: () => armazenados }
}

describe('cadastro de equipamentos com dependências injetadas', () => {
  it('normaliza e persiste um cadastro sem acessar o navegador', () => {
    const { cadastro, registrar, ler } = montar()
    const criado = cadastro.salvarRascunho(
      {
        frota: ' FL-002 ',
        fabricante: ' Volvo ',
        modelo: ' VM ',
        categoria: ' Caminhão ',
        ativo: true,
      },
      null,
    )
    expect(criado).toMatchObject({ id: 'novo', frota: 'FL-002', fabricante: 'Volvo' })
    expect(ler()).toHaveLength(2)
    expect(registrar).toHaveBeenCalled()
  })

  it('recusa duplicidade antes da gravação', () => {
    const { cadastro, ler } = montar()
    expect(() => cadastro.salvarRascunho({ ...base, frota: ' fl-001 ' }, null)).toThrow(/frota/i)
    expect(ler()).toHaveLength(1)
  })

  it('preserva o registro quando o repositório falha', () => {
    const cadastro = criarCadastroEquipamentos(
      {
        listar: () => [base],
        salvar: () => {
          throw new Error('Sem espaço no dispositivo')
        },
      },
      () => {},
      () => 'novo',
    )
    expect(() => cadastro.salvarRascunho({ ...base, frota: 'FL-002' }, null)).toThrow(
      'Sem espaço no dispositivo',
    )
  })

  it('não registra alteração que não persistiu e reverte cadastro quando o histórico falha', () => {
    const registrar = vi.fn()
    const falho = criarCadastroEquipamentos(
      {
        listar: () => [base],
        salvar: () => {
          throw new Error('Sem espaço')
        },
      },
      registrar,
      () => 'novo',
    )
    expect(() => falho.atualizar('1', { placa: 'ABC1D23' })).toThrow('Sem espaço')
    expect(registrar.mock.calls.every(([itens]) => itens[0].placa === undefined)).toBe(true)

    let itens = [base]
    const cadastro = criarCadastroEquipamentos(
      {
        listar: () => itens,
        salvar: (novos) => {
          itens = novos
        },
      },
      (lista) => {
        if (lista[0]?.placa) throw new Error('Histórico indisponível')
      },
      () => 'novo',
    )
    expect(() => cadastro.atualizar('1', { placa: 'ABC1D23' })).toThrow('Histórico indisponível')
    expect(itens).toEqual([base])
  })

  it('registra a inclusão real e preserva datas conhecidas ou desconhecidas ao editar', () => {
    let itens = [base]
    const cadastro = criarCadastroEquipamentos(
      {
        listar: () => itens,
        salvar: (novos) => {
          itens = novos
        },
      },
      () => {},
      () => 'novo',
      () => new Date('2026-12-07T13:00:00Z'),
    )
    const criado = cadastro.salvarRascunho({ ...base, frota: 'FL-002' }, null)
    expect(criado.criadoEm).toBe('2026-12-07T13:00:00.000Z')
    expect(
      cadastro.salvarRascunho(
        { ...criado, modelo: 'VM atualizado', criadoEm: '2000-01-01' },
        criado.id,
      ).criadoEm,
    ).toBe(criado.criadoEm)
    expect(
      cadastro.salvarRascunho({ ...base, modelo: 'Outro modelo' }, base.id).criadoEm,
    ).toBeUndefined()
  })
})
