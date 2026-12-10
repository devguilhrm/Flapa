import type { FalhaResolvida, GrupoPareto, OrdemManutencao } from './dados'

export function haSobreposicao(
  candidata: Pick<OrdemManutencao, 'mantenedorId' | 'inicio' | 'fim'>,
  ordens: OrdemManutencao[],
) {
  return ordens.some(
    (ordem) =>
      ordem.mantenedorId === candidata.mantenedorId &&
      candidata.inicio < ordem.fim &&
      candidata.fim > ordem.inicio,
  )
}

export function calcularPareto(
  falhas: FalhaResolvida[],
  dimensao: 'causa' | 'equipamento',
): GrupoPareto[] {
  const totais = new Map<string, number>()
  for (const falha of falhas) {
    if (falha.quantidade <= 0) continue
    totais.set(falha[dimensao], (totais.get(falha[dimensao]) ?? 0) + falha.quantidade)
  }
  const grupos = [...totais].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'))
  const total = grupos.reduce((soma, [, quantidade]) => soma + quantidade, 0)
  let acumulado = 0
  return grupos.map(([nome, quantidade]) => {
    acumulado += quantidade
    return { nome, quantidade, acumulado: total ? Math.round((acumulado / total) * 100) : 0 }
  })
}
