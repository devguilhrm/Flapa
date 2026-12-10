import dados from './dados-demonstracao.json'
import type { FalhaResolvida, Mantenedor, OrdemManutencao } from '../domain/dados'
import { diaSaoPaulo, somarDias } from '../domain/datas'

export const mantenedores: Mantenedor[] = dados.mantenedores
export const falhasResolvidas: FalhaResolvida[] = dados.falhasResolvidas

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
