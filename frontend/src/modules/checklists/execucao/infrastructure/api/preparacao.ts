import type { PedidoPreparacao, PreparacaoInspecao } from '../../domain/preparacao'
export type PreparacaoDto = {
  correctionReason?: string | null
  details: {
    location: string
    operator: string
    notes: string
    hourMeter: string | null
    odometer: string | null
    observedAt: string | null
  }
}
export function converterPreparacao(dto: PreparacaoDto): PreparacaoInspecao {
  return {
    motivoCorrecao: dto.correctionReason ?? '',
    local: dto.details.location,
    operador: dto.details.operator,
    observacao: dto.details.notes,
    horimetro: dto.details.hourMeter ?? '',
    quilometragem: dto.details.odometer ?? '',
    observadaEm: dto.details.observedAt ?? '',
  }
}
export function comandoPreparacao(pedido: PedidoPreparacao) {
  const dados = pedido.conteudo
  return {
    id: pedido.id,
    ...(dados.motivoCorrecao?.trim() ? { correctionReason: dados.motivoCorrecao.trim() } : {}),
    expectedVersion: pedido.versaoBase,
    location: dados.local,
    operator: dados.operador,
    notes: dados.observacao,
    hourMeter: dados.horimetro || null,
    odometer: dados.quilometragem || null,
    observedAt: dados.horimetro || dados.quilometragem ? dados.observadaEm : null,
  }
}
