import { instanteNoFuso } from '../../../../lib/datetime'
import type { RepositorioAgendaCentral } from '../domain/contratos'
import type { Agendamento, FiltroAgenda, NovaProgramacao } from '../domain/dados'
import { intervaloAgenda } from '../domain/regras'

export function criarAgendaCentral(
  repositorio: RepositorioAgendaCentral,
  contexto: () => { id: string; frenteId?: string } | null,
) {
  function atual() {
    const usuario = contexto()
    if (!usuario?.frenteId)
      throw new Error('Selecione uma frente operacional para consultar a agenda.')
    return { id: usuario.id, frenteId: usuario.frenteId }
  }
  async function listar(filtro: FiltroAgenda, agora: Date, signal?: AbortSignal, pessoal = false) {
    const usuario = atual()
    const intervalo = intervaloAgenda(filtro, agora)
    const diaSeguinte = new Date(`${intervalo.fim}T12:00:00Z`)
    diaSeguinte.setUTCDate(diaSeguinte.getUTCDate() + 1)
    return repositorio.listar(
      usuario.frenteId,
      instanteNoFuso(`${intervalo.inicio}T00:00`),
      instanteNoFuso(`${diaSeguinte.toISOString().slice(0, 10)}T00:00`),
      pessoal ? usuario.id : undefined,
      signal,
    )
  }
  return {
    consultarExecucao: repositorio.consultarExecucao,
    iniciar: repositorio.iniciar,
    listar,
    pessoal: (
      agora: Date,
      signal?: AbortSignal,
      filtro: FiltroAgenda = { periodo: 'hoje', data: '', frente: '' },
    ) => listar(filtro, agora, signal, true),
    async referencias(signal?: AbortSignal) {
      const frente = atual().frenteId
      const [equipamentos, responsaveis] = await Promise.all([
        repositorio.equipamentos(frente, signal),
        repositorio.responsaveis(frente, signal),
      ])
      return { equipamentos, responsaveis }
    },
    async reservar(pedido: NovaProgramacao) {
      if (
        !pedido.equipamentoId ||
        !pedido.responsavelId ||
        !pedido.checklistVersionId ||
        !Number.isFinite(Date.parse(pedido.inicio)) ||
        !Number.isFinite(Date.parse(pedido.fim)) ||
        Date.parse(pedido.inicio) >= Date.parse(pedido.fim)
      )
        throw new Error('Selecione equipamento, checklist, responsável e intervalo válidos.')
      return repositorio.reservar(pedido)
    },
    obter: repositorio.obter,
    async documento(item: Agendamento, signal?: AbortSignal) {
      if (!item.central?.documentoId)
        throw new Error('O atendimento ainda não possui documento vinculado. Consulte a inspeção.')
      return repositorio.baixarDocumento(item.central.documentoId, signal)
    },
    checklists: repositorio.checklists,
    reprogramar: repositorio.reprogramar,
    async desfazerReprogramacao(atualizado: Agendamento, anterior: Agendamento) {
      if (!anterior.central || !anterior.equipamentoId || atualizado.id !== anterior.id)
        throw new Error('Consulte a programação original antes de desfazer a alteração.')
      return repositorio.reprogramar(atualizado, {
        equipamentoId: anterior.equipamentoId,
        responsavelId: anterior.central.responsavelId,
        checklistVersionId: anterior.central.checklistVersionId,
        inicio: anterior.programadaPara,
        fim: new Date(
          Date.parse(anterior.programadaPara) + anterior.duracaoMinutos * 60000,
        ).toISOString(),
        operador: anterior.operador ?? '',
        motivo: 'Reversão da reprogramação pelo gestor.',
      })
    },
    cancelar: repositorio.cancelar,
    restaurar: repositorio.restaurar,
    solicitarCancelamento: repositorio.solicitarCancelamento,
    decidirCancelamento: repositorio.decidirCancelamento,
  }
}
