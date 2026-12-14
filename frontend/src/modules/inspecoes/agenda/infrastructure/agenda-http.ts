import { requisitarApi, requisitarArquivoApi, requisitarPaginaApi } from '../../../../lib/api'
import { ErroApi } from '../../../../lib/erro-api'
import type { RepositorioAgendaCentral } from '../domain/contratos'
import type { Agendamento } from '../domain/dados'
import { converterProgramacao, type ProgramacaoDto } from './api/programacao'
import { converterExecucao, type ExecucaoProgramadaDto } from './api/execucao'
import {
  converterChecklistAgenda,
  converterEquipamentoAgenda,
  converterResponsavelAgenda,
  type ChecklistAgendaDto,
  type EquipamentoAgendaDto,
  type ResponsavelAgendaDto,
} from './api/referencias'

function versao(item: Agendamento) {
  if (!item.central) throw new Error('Consulte a versão central da programação antes de alterar.')
  return item.central.versao
}
async function comando(path: string, body: unknown) {
  return converterProgramacao(
    await requisitarApi<ProgramacaoDto>(path, { method: 'POST', body: JSON.stringify(body) }),
  )
}
export const agendaHttp: RepositorioAgendaCentral = {
  async consultarExecucao(id, signal) {
    const resultado = await requisitarApi<ExecucaoProgramadaDto | undefined>(
      `schedule/${encodeURIComponent(id)}/execution`,
      { signal },
    )
    return resultado ? converterExecucao(resultado) : null
  },
  async iniciar(item, checklistVersionId) {
    return converterExecucao(
      await requisitarApi<ExecucaoProgramadaDto>(`schedule/${encodeURIComponent(item.id)}/start`, {
        method: 'POST',
        body: JSON.stringify({ expectedVersion: versao(item), checklistVersionId }),
      }),
    )
  },
  async baixarDocumento(id, signal) {
    const arquivo = await requisitarArquivoApi(`reports/${encodeURIComponent(id)}/file`, { signal })
    const bytes = new Uint8Array(await arquivo.arrayBuffer())
    if (
      arquivo.type.split(';')[0] !== 'application/pdf' ||
      new TextDecoder().decode(bytes.slice(0, 5)) !== '%PDF-'
    )
      throw new ErroApi(
        200,
        'O servidor não retornou um PDF válido. Tente novamente.',
        'INVALID_RESPONSE',
      )
    return bytes
  },
  async listar(frenteId, inicio, fim, responsavelId, signal) {
    const resultado: Agendamento[] = []
    for (let offset = 0; ; offset += 100) {
      const filtros = new URLSearchParams({
        workFrontId: frenteId,
        from: inicio,
        to: fim,
        limit: '100',
        offset: String(offset),
      })
      if (responsavelId) filtros.set('responsibleId', responsavelId)
      const pagina = await requisitarApi<ProgramacaoDto[]>(`schedule?${filtros}`, { signal })
      resultado.push(...pagina.map(converterProgramacao))
      if (pagina.length < 100) return resultado
    }
  },
  async obter(id, signal) {
    return converterProgramacao(await requisitarApi<ProgramacaoDto>(`schedule/${id}`, { signal }))
  },
  async equipamentos(frenteId, signal) {
    const itens: Awaited<ReturnType<RepositorioAgendaCentral['equipamentos']>> = []
    for (let offset = 0; ; ) {
      const pagina = await requisitarPaginaApi<EquipamentoAgendaDto>(
        `catalog/equipment?${new URLSearchParams({ workFrontId: frenteId, limit: '100', offset: String(offset) })}`,
        { signal },
      )
      itens.push(...pagina.itens.map(converterEquipamentoAgenda))
      if (!pagina.temProxima) return itens
      if (!pagina.itens.length)
        throw new Error('A consulta de equipamentos não avançou. Atualize a agenda.')
      offset += pagina.itens.length
    }
  },
  async responsaveis(frenteId, signal) {
    return (
      await requisitarApi<ResponsavelAgendaDto[]>(
        `catalog/users?workFrontId=${encodeURIComponent(frenteId)}`,
        { signal },
      )
    ).map(converterResponsavelAgenda)
  },
  async checklists(equipamentoId, categoria, signal) {
    return (
      await requisitarApi<ChecklistAgendaDto[]>(`catalog/equipment/${equipamentoId}/checklists`, {
        signal,
      })
    ).map((item) => converterChecklistAgenda(item, categoria))
  },
  reservar: (pedido) =>
    comando('schedule', {
      id: pedido.id,
      equipmentId: pedido.equipamentoId,
      responsibleId: pedido.responsavelId,
      checklistVersionId: pedido.checklistVersionId,
      operator: pedido.operador,
      startsAt: pedido.inicio,
      endsAt: pedido.fim,
      nonconformityId: pedido.nonconformityId,
    }),
  reprogramar: (item, pedido) =>
    comando(`schedule/${item.id}/reschedule`, {
      expectedVersion: versao(item),
      responsibleId: pedido.responsavelId,
      startsAt: pedido.inicio,
      endsAt: pedido.fim,
      reason: pedido.motivo,
      execution: {
        equipmentId: pedido.equipamentoId,
        checklistVersionId: pedido.checklistVersionId,
        operator: pedido.operador,
      },
    }),
  cancelar: (item, motivo) =>
    comando(`schedule/${item.id}/cancel`, { expectedVersion: versao(item), reason: motivo }),
  restaurar: (item, motivo) =>
    comando(`schedule/${item.id}/restore`, { expectedVersion: versao(item), reason: motivo }),
  solicitarCancelamento: (item, id, motivo) =>
    comando(`schedule/${item.id}/cancellation-requests`, {
      id,
      expectedVersion: versao(item),
      reason: motivo,
    }),
  decidirCancelamento: (item, aprovar, motivo) => {
    const pedido = item.central?.pedidoCancelamento
    if (!pedido) throw new Error('Consulte a solicitação de cancelamento corrente.')
    return comando(`schedule/${item.id}/cancellation-requests/${pedido.id}/decision`, {
      expectedVersion: versao(item),
      approved: aprovar,
      reason: motivo,
    })
  },
}
