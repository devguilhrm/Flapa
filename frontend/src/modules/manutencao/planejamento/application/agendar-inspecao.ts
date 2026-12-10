import type { PedidoAgenda } from '../../../inspecoes/agenda/application/agendar'
import type { RegistrarAlteracaoAgenda } from '../../../inspecoes/agenda/domain/contratos'
import type {
  Agendamento,
  EquipamentoAgenda,
  ModeloAgenda,
} from '../../../inspecoes/agenda/domain/dados'

type AgendarInspecao = (
  pedido: PedidoAgenda,
  equipamentos: EquipamentoAgenda[],
  modelos: ModeloAgenda[],
  agora?: Date,
  edicao?: Agendamento,
) => Agendamento
type ValidarHorario = (
  inspetor: string,
  inicio: string,
  duracao: number,
  id?: string,
  equipamentoId?: string,
) => void

export function criarAgendamentoInspecaoEquipe(
  agendar: AgendarInspecao,
  registrar: RegistrarAlteracaoAgenda,
  validar: ValidarHorario,
) {
  return (
    pedido: PedidoAgenda,
    equipamentos: EquipamentoAgenda[],
    modelos: ModeloAgenda[],
    agora = new Date(),
    edicao?: Agendamento,
  ) => {
    validar(
      pedido.inspetor,
      `${pedido.data}T${pedido.hora}:00-03:00`,
      pedido.duracao,
      edicao?.id,
      pedido.equipamentoId,
    )
    return registrar(
      edicao,
      () => agendar(pedido, equipamentos, modelos, agora, edicao),
      (item) =>
        validar(
          item.inspetor,
          item.programadaPara,
          item.duracaoMinutos,
          item.id,
          item.equipamentoId,
        ),
    )
  }
}
