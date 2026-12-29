import type { FalhaResolvida, Mantenedor, OrdemManutencao } from '../domain/dados'
import { diaSaoPaulo, somarDias } from '../domain/datas'
import dados from './dados-demonstracao.json'

export const mantenedores: Mantenedor[] = dados.mantenedores
export const falhasResolvidas: FalhaResolvida[] = dados.falhasResolvidas.flatMap((falha, grupo) =>
  Array.from({ length: falha.quantidade }, (_, indice) => ({
    ...falha,
    quantidade: 1,
    data: `2026-${String((indice % 6) + 1).padStart(2, '0')}-${String(5 + grupo).padStart(2, '0')}`,
  })),
)

export function ordensExemplo(): OrdemManutencao[] {
  const hoje = diaSaoPaulo()
  return dados.ordens.map((ordem) => {
    const dia = somarDias(hoje, ordem.dia)
    return {
      id: ordem.id,
      mantenedorId: ordem.mantenedorId,
      equipamento: ordem.equipamento,
      atividade: ordem.atividade,
      inicio: `${dia}T${ordem.inicio}`,
      fim: `${dia}T${ordem.fim}`,
      origem: 'exemplo',
    }
  })
}
