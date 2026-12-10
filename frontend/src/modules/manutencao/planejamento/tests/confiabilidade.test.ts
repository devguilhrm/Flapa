import { describe, expect, it } from 'vitest'
import { criarConsultaConfiabilidade } from '../application/consultar-confiabilidade'
import { calcularConfiabilidade } from '../domain/confiabilidade'
import { estimarConfiabilidade } from '../domain/estimar-confiabilidade'
import type { RegistroConfiabilidade } from '../domain/dados'
import { falhasResolvidas } from '../infrastructure/exemplos'
import { fonteConfiabilidadeExemplo } from '../infrastructure/fonte-confiabilidade-exemplo'

const registros: RegistroConfiabilidade[] = [
  { equipamento: 'A', periodo: '2026-01', horasOperacao: 80, horasReparo: 20, falhasResolvidas: 2 },
  { equipamento: 'A', periodo: '2026-02', horasOperacao: 20, horasReparo: 0, falhasResolvidas: 0 },
  {
    equipamento: 'B',
    periodo: '2026-01',
    horasOperacao: 100,
    horasReparo: 10,
    falhasResolvidas: 1,
  },
]

describe('indicadores de confiabilidade', () => {
  it('estima R(t) sob taxa constante e não inventa valor sem MTBF', () => {
    expect(estimarConfiabilidade(0, 100)).toBe(1)
    expect(estimarConfiabilidade(100, 100)).toBeCloseTo(Math.exp(-1))
    expect(estimarConfiabilidade(24, null)).toBeNull()
    expect(estimarConfiabilidade(24, 0)).toBeNull()
    expect(estimarConfiabilidade(-1, 100)).toBeNull()
  })
  it('agrega numeradores e denominadores antes de calcular os três indicadores', () => {
    const indicadores = calcularConfiabilidade(registros.slice(0, 2))
    expect(indicadores.mtbf).toBe(50)
    expect(indicadores.mttr).toBe(10)
    expect(indicadores.disponibilidade).toBeCloseTo((100 / 120) * 100)
  })

  it('distingue zero de indisponibilidade e rejeita entradas inválidas', () => {
    expect(calcularConfiabilidade([])).toMatchObject({
      mtbf: null,
      mttr: null,
      disponibilidade: null,
    })
    expect(calcularConfiabilidade([registros[1]])).toMatchObject({
      mtbf: null,
      mttr: null,
      disponibilidade: 100,
    })
    expect(() => calcularConfiabilidade([{ ...registros[0], horasOperacao: Number.NaN }])).toThrow(
      /inválidas/,
    )
    expect(() => calcularConfiabilidade([{ ...registros[0], falhasResolvidas: 1.5 }])).toThrow(
      /inválidas/,
    )
  })

  it('filtra equipamento e preserva meses com indicador indisponível', () => {
    const consultar = criarConsultaConfiabilidade({ listar: () => registros })
    const resultado = consultar('A')
    expect(resultado.equipamentos).toEqual(['A', 'B'])
    expect(resultado.total.falhasResolvidas).toBe(2)
    expect(resultado.serie.map((item) => item.periodo)).toEqual(['2026-01', '2026-02'])
    expect(resultado.serie[1].mtbf).toBeNull()
    expect(consultar().total.falhasResolvidas).toBe(3)
  })

  it('mantém a contagem mensal da amostra coerente com o Pareto por equipamento', () => {
    const mensais = fonteConfiabilidadeExemplo.listar()
    const equipamentos = [...new Set(mensais.map((item) => item.equipamento))]
    expect(calcularConfiabilidade(mensais).falhasResolvidas).toBe(100)
    for (const equipamento of equipamentos) {
      const totalMensal = calcularConfiabilidade(
        mensais.filter((item) => item.equipamento === equipamento),
      ).falhasResolvidas
      const totalPareto = falhasResolvidas
        .filter((item) => item.equipamento === equipamento)
        .reduce((soma, item) => soma + item.quantidade, 0)
      expect(totalMensal).toBe(totalPareto)
    }
  })
})
