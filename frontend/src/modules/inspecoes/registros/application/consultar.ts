import type { ConsultaGestao } from '../domain/filtros'
import { consultarGestaoInspecoes } from '../domain/filtros'
export function criarConsultaGestaoInspecoes(agora: () => Date) {
  return (filtro: ConsultaGestao) => consultarGestaoInspecoes(filtro, agora())
}
