import { describe, expect, it } from 'vitest'
import { criarGerenciadorOrdens } from '../application/gerenciar'
import type { OrdemManutencao } from '../domain/dados'
import { calcularPareto, haSobreposicao } from '../domain/regras'
import { repositorioOrdensLocal } from '../infrastructure/repositorio-local'

const exemplo: OrdemManutencao = {
  id: 'ex-1',
  mantenedorId: 'ana',
  equipamento: 'Escavadeira 203',
  atividade: 'Elétrica',
  inicio: '2026-12-02T08:00',
  fim: '2026-12-02T11:00',
  origem: 'exemplo',
}

describe('planejamento de manutenção', () => {
  it('move uma ordem preservando a duração e rejeita conflito sem gravar', () => {
    let locais: OrdemManutencao[] = []
    const gerenciador = criarGerenciadorOrdens(
      {
        listar: () => locais,
        salvar: (itens) => {
          locais = itens
        },
      },
      [{ id: 'ana', nome: 'Ana', especialidade: 'Elétrica' }],
      () => [exemplo],
      () => 'nova',
    )
    gerenciador.reprogramar('ex-1', '2026-12-03T09:30')
    expect(gerenciador.listar()).toHaveLength(1)
    expect(gerenciador.listar()[0]).toMatchObject({
      inicio: '2026-12-03T09:30',
      fim: '2026-12-03T12:30',
    })
    gerenciador.agendar({
      mantenedorId: 'ana',
      equipamento: 'B',
      atividade: 'Reparo',
      inicio: '2026-12-03T14:00',
      fim: '2026-12-03T16:00',
    })
    expect(() => gerenciador.reprogramar('ex-1', '2026-12-03T13:00')).toThrow(/já possui/)
    expect(gerenciador.listar()[0].inicio).toBe('2026-12-03T09:30')
  })
  it('bloqueia sobreposição para o mesmo mantenedor e permite intervalos adjacentes ou outra pessoa', () => {
    expect(
      haSobreposicao({ mantenedorId: 'ana', inicio: '2026-12-02T10:00', fim: '2026-12-02T12:00' }, [
        exemplo,
      ]),
    ).toBe(true)
    expect(
      haSobreposicao({ mantenedorId: 'ana', inicio: '2026-12-02T11:00', fim: '2026-12-02T12:00' }, [
        exemplo,
      ]),
    ).toBe(false)
    expect(
      haSobreposicao(
        { mantenedorId: 'bruno', inicio: '2026-12-02T10:00', fim: '2026-12-02T12:00' },
        [exemplo],
      ),
    ).toBe(false)
  })

  it('não persiste ordem conflitante e permite remover apenas as criadas localmente', () => {
    let locais: OrdemManutencao[] = []
    const gerenciador = criarGerenciadorOrdens(
      {
        listar: () => locais,
        salvar: (ordens) => {
          locais = ordens
        },
      },
      [{ id: 'ana', nome: 'Ana', especialidade: 'Elétrica' }],
      () => [exemplo],
      () => 'local-1',
    )
    const nova = {
      mantenedorId: 'ana',
      equipamento: 'Caminhão',
      atividade: 'Freios',
      inicio: '2026-12-02T10:00',
      fim: '2026-12-02T12:00',
    }
    expect(() => gerenciador.agendar(nova)).toThrow(/já possui uma ordem/)
    expect(locais).toHaveLength(0)
    gerenciador.agendar({ ...nova, inicio: '2026-12-02T11:00' })
    expect(locais).toHaveLength(1)
    expect(() => gerenciador.remover(exemplo.id)).toThrow(/Apenas ordens/)
    gerenciador.remover('local-1')
    expect(locais).toHaveLength(0)
    expect(() =>
      gerenciador.agendar({ ...nova, inicio: '2026-12-02T23:00', fim: '2026-12-03T01:00' }),
    ).toThrow(/mesmo dia/)
  })

  it('ordena o Pareto, agrega causas e calcula o acumulado sem afirmar uma proporção fixa', () => {
    const grupos = calcularPareto(
      [
        { equipamento: 'A', causa: 'Hidráulica', quantidade: 3 },
        { equipamento: 'B', causa: 'Hidráulica', quantidade: 2 },
        { equipamento: 'A', causa: 'Freios', quantidade: 3 },
        { equipamento: 'C', causa: 'Elétrica', quantidade: 2 },
      ],
      'causa',
    )
    expect(grupos).toEqual([
      { nome: 'Hidráulica', quantidade: 5, acumulado: 50 },
      { nome: 'Freios', quantidade: 3, acumulado: 80 },
      { nome: 'Elétrica', quantidade: 2, acumulado: 100 },
    ])
  })

  it('persiste ordens locais e rejeita conteúdo inválido do navegador', () => {
    const chave = 'flapa-manutencao-ordens-v1'
    try {
      repositorioOrdensLocal.salvar([{ ...exemplo, origem: 'local' }])
      expect(repositorioOrdensLocal.listar()).toEqual([{ ...exemplo, origem: 'local' }])
      localStorage.setItem(chave, JSON.stringify([{ id: 'incompleta' }]))
      expect(() => repositorioOrdensLocal.listar()).toThrow(/inválidos/)
    } finally {
      localStorage.removeItem(chave)
    }
  })
})
