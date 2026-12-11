import type { Agendamento } from '../../../inspecoes/api/domain'
import type { Mantenedor, OrdemManutencao } from './dados'

export function validarConflitoInspecoes(
  ordem: Pick<OrdemManutencao, 'mantenedorId' | 'inicio' | 'fim'>,
  mantenedores: Mantenedor[],
  inspecoes: Agendamento[],
) {
  const responsavel = mantenedores
    .find((pessoa) => pessoa.id === ordem.mantenedorId)
    ?.nome.trim()
    .toLocaleLowerCase('pt-BR')
  const inicio = Date.parse(`${ordem.inicio}-03:00`)
  const fim = Date.parse(`${ordem.fim}-03:00`)
  const conflito = inspecoes.some((item) => {
    const horario = Date.parse(item.programadaPara)
    return (
      item.situacao === 'PENDENTE' &&
      item.inspetor.trim().toLocaleLowerCase('pt-BR') === responsavel &&
      inicio < horario + item.duracaoMinutos * 60_000 &&
      fim > horario
    )
  })
  if (conflito) throw new Error('Este mantenedor já possui uma inspeção nesse intervalo.')
}
