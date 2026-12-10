import type { FiltroAgenda, RepositorioAgenda } from '../domain/dados'
import { resumirAgenda } from '../domain/regras'

export function criarConsultaAgenda(repositorio: RepositorioAgenda) {
  return (filtro: FiltroAgenda, agora = new Date()) =>
    resumirAgenda(repositorio.listar(agora), filtro, agora)
}
