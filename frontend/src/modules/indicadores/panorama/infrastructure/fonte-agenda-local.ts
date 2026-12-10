import type { AgendamentoPanorama, FonteAgendaPanorama } from '../domain/dados'

export function criarFonteAgendaLocal(
  listarAgenda: () => AgendamentoPanorama[],
): FonteAgendaPanorama {
  return {
    listar: () =>
      listarAgenda().map((item) => ({
        id: item.id,
        frota: item.frota,
        inspetor: item.inspetor,
        frente: item.frente,
        programadaPara: item.programadaPara,
        situacao: item.situacao,
      })),
  }
}
