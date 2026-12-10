import type {
  DiaConclusoes,
  FonteAgendaConclusoes,
  OcorrenciaConclusoes,
  RegistroConclusoes,
} from '../domain/dados'
import { analisarConclusoes } from '../domain/regras'

export function criarConsultaConclusoes(fonteAgenda: FonteAgendaConclusoes) {
  return (
    serie: DiaConclusoes[],
    registros: RegistroConclusoes[],
    ocorrencias: OcorrenciaConclusoes[],
    frente: string,
    agora = new Date(),
  ) => {
    try {
      return analisarConclusoes(
        serie,
        registros,
        ocorrencias,
        fonteAgenda.listar(agora),
        frente,
        agora,
      )
    } catch {
      return analisarConclusoes(serie, registros, ocorrencias, null, frente, agora)
    }
  }
}
