import type { Agendamento, AlteracaoAgenda } from './dados'

export type RegistrarAlteracaoAgenda = <T extends Agendamento | null>(
  anterior: Agendamento | undefined,
  executar: () => T,
  validarRestauracao: (item: Agendamento) => void,
) => AlteracaoAgenda<T>
