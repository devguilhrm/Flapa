import type {
  Agendamento,
  AlteracaoAgenda,
  EquipamentoAgenda,
  ExecucaoProgramada,
  ModeloAgenda,
  NovaProgramacao,
  Reprogramacao,
  ResponsavelAgenda,
} from './dados'

export type RepositorioAgendaCentral = {
  listar(
    frenteId: string,
    inicio: string,
    fim: string,
    responsavelId?: string,
    signal?: AbortSignal,
  ): Promise<Agendamento[]>
  obter(id: string, signal?: AbortSignal): Promise<Agendamento>
  consultarExecucao(id: string, signal?: AbortSignal): Promise<ExecucaoProgramada | null>
  iniciar(item: Agendamento, checklistVersionId: string): Promise<ExecucaoProgramada>
  baixarDocumento(id: string, signal?: AbortSignal): Promise<Uint8Array>
  equipamentos(frenteId: string, signal?: AbortSignal): Promise<EquipamentoAgenda[]>
  responsaveis(frenteId: string, signal?: AbortSignal): Promise<ResponsavelAgenda[]>
  checklists(
    equipamentoId: string,
    categoria: string,
    signal?: AbortSignal,
  ): Promise<ModeloAgenda[]>
  reservar(pedido: NovaProgramacao): Promise<Agendamento>
  reprogramar(item: Agendamento, pedido: Reprogramacao): Promise<Agendamento>
  cancelar(item: Agendamento, motivo: string): Promise<Agendamento>
  restaurar(item: Agendamento, motivo: string): Promise<Agendamento>
  solicitarCancelamento(item: Agendamento, id: string, motivo: string): Promise<Agendamento>
  decidirCancelamento(item: Agendamento, aprovar: boolean, motivo: string): Promise<Agendamento>
}

export type RegistrarAlteracaoAgenda = <T extends Agendamento | null>(
  anterior: Agendamento | undefined,
  executar: () => T,
  validarRestauracao: (item: Agendamento) => void,
) => AlteracaoAgenda<T>
