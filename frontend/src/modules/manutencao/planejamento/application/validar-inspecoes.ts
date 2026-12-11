import type { Agendamento } from '../../../inspecoes/api/domain'
import { validarConflitoInspecoes } from '../domain/conflitos-inspecoes'
import type { Mantenedor, OrdemManutencao } from '../domain/dados'
export function criarValidacaoAgendaInspecoes(
  mantenedores: Mantenedor[],
  listar: () => Agendamento[],
) {
  return (ordem: Pick<OrdemManutencao, 'mantenedorId' | 'inicio' | 'fim'>) =>
    validarConflitoInspecoes(ordem, mantenedores, listar())
}
