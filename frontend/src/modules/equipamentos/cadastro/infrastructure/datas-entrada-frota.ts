import type { Equipamento } from '../domain/dados'

const primeiroDia = Date.UTC(2025, 5, 1)
const ultimoDia = Date.UTC(2026, 5, 1)
const umDia = 86_400_000

export function preencherDatasEntradaFrota(
  equipamentos: Equipamento[],
  sortear: () => number = Math.random,
): Equipamento[] {
  const diasDisponiveis = (ultimoDia - primeiroDia) / umDia + 1
  return equipamentos.map((equipamento) => {
    if (equipamento.entradaFrotaEm) return equipamento
    const deslocamento = Math.floor(sortear() * diasDisponiveis)
    return {
      ...equipamento,
      entradaFrotaEm: new Date(primeiroDia + deslocamento * umDia).toISOString().slice(0, 10),
      entradaFrotaDemonstrativa: true,
    }
  })
}
