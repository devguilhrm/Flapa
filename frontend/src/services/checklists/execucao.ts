import type { GrupoChecklist, RespostaChecklist } from '../../models/checklistsModel'
import { checklistService } from './modelos'
import { servicoEquipamentos } from '../equipamentos/cadastro'
import { inspecoesDemonstrativas } from '../../data/inspecoes'
import { requisitarApi } from '../../lib/api'

export type DadosExecucaoChecklist = {
  inspecao: { id: string; codigo: string; equipamento: string; categoria: string; inspetor: string }
  revisao: {
    id: string
    numero: number
    status: 'RASCUNHO' | 'SELADA' | 'CANCELADA'
    versaoLock: number
    podeEditar: boolean
  }
  checklist: { id: string; nome: string; tipo: string; versao: number; grupos: GrupoChecklist[] }
  respostas: Record<string, RespostaChecklist>
  pendencias: Record<string, string[]>
}

export type EstadoSalvamento =
  | 'Salvando'
  | 'Salvo'
  | 'Falha ao salvar'
  | 'Conflito de versão'
  | 'Alterações pendentes'
type ErroLocal = Error & { status?: number }
type RascunhoLocal = { versaoLock: number; respostas: Record<string, RespostaChecklist> }

function chaveRascunho(inspecaoId: string) {
  return `flapa-checklist-inspecao-${inspecaoId}`
}

function lerRascunho(inspecaoId: string): RascunhoLocal {
  try {
    const salvo = localStorage.getItem(chaveRascunho(inspecaoId))
    return salvo ? (JSON.parse(salvo) as RascunhoLocal) : { versaoLock: 1, respostas: {} }
  } catch {
    return { versaoLock: 1, respostas: {} }
  }
}

type RespostaApi = {
  id: string
  item_id: string
  condicao: RespostaChecklist['condicao']
  observacao: string
  respondida_em: string
}
type EvidenciaApi = {
  id: string
  resposta_id: string
  nome: string
  status: string
}

type ResumoRevisaoApi = { id: string; status: string; versao_lock: number } | null
type InspecaoApi = { id: string; codigo: string; revisao_atual: ResumoRevisaoApi }
type RevisaoApi = {
  id: string
  numero: number
  versao_checklist_id: string
  status: 'RASCUNHO' | 'SELADA' | 'CANCELADA' | string
  versao_lock: number
  snapshot_cadastro: {
    equipamento?: { frota?: string; patrimonio?: string; placa?: string }
    modelo?: { nome?: string }
    fabricante?: { nome?: string }
    categoria?: { nome?: string }
    inspetor?: { nome?: string }
  }
  respostas: RespostaApi[]
}

function calcularPendencias(
  grupos: GrupoChecklist[],
  respostas: Record<string, RespostaChecklist>,
) {
  const pendencias: Record<string, string[]> = {}
  for (const grupo of grupos)
    for (const item of grupo.itens) {
      const resposta = respostas[item.id]
      const faltantes: string[] = []
      if (item.obrigatorio && !resposta?.condicao)
        faltantes.push('Resposta obrigatória não informada.')
      if (resposta?.condicao === 'NAO_APLICAVEL' && !resposta.observacao.trim())
        faltantes.push('Justifique por que o item não se aplica.')
      if (resposta?.condicao === 'NAO_CONFORME') {
        if (item.exigeObservacaoNc && !resposta.observacao.trim())
          faltantes.push('Observação obrigatória para não conformidade.')
        if (item.exigeEvidenciaNc && !resposta.evidenciaIds?.length)
          faltantes.push('Evidência obrigatória para não conformidade.')
      }
      if (faltantes.length) pendencias[item.id] = faltantes
    }
  return pendencias
}

function falha(status: number, detalhe: string): ErroLocal {
  const erro = new Error(detalhe) as ErroLocal
  erro.status = status
  return erro
}

export const execucaoChecklistService = {
  async carregar(inspecaoId: string, modoDemo = false): Promise<DadosExecucaoChecklist> {
    if (modoDemo) {
      const inspecao = inspecoesDemonstrativas.find((item) => item.id === inspecaoId)
      const equipamento = inspecao && servicoEquipamentos.buscarPorId(inspecao.equipamento_id)
      const modelo = equipamento && checklistService.buscarModeloPorCategoria(equipamento.categoria)
      if (!inspecao || !equipamento || !modelo)
        throw falha(404, 'Inspeção não encontrada neste dispositivo.')

      const rascunho = lerRascunho(inspecaoId)
      const editavel = ['EM_ANDAMENTO', 'RASCUNHO'].includes(inspecao.situacao)
      return {
        inspecao: {
          id: inspecao.id,
          codigo: inspecao.codigo,
          equipamento: `${equipamento.frota} ${equipamento.fabricante} ${equipamento.modelo}`,
          categoria: equipamento.categoria,
          inspetor: inspecao.responsavel,
        },
        revisao: {
          id: `${inspecaoId}-revisao-1`,
          numero: 1,
          status:
            inspecao.situacao === 'CANCELADA' ? 'CANCELADA' : editavel ? 'RASCUNHO' : 'SELADA',
          versaoLock: rascunho.versaoLock,
          podeEditar: editavel,
        },
        checklist: {
          id: modelo.id,
          nome: modelo.nome,
          tipo: modelo.tipo,
          versao: modelo.versao,
          grupos: modelo.grupos,
        },
        respostas: rascunho.respostas,
        pendencias: calcularPendencias(modelo.grupos, rascunho.respostas),
      }
    }
    const inspecao = await requisitarApi<InspecaoApi>(`inspecoes/${inspecaoId}/`)
    const resumo = inspecao.revisao_atual
    if (!resumo) throw falha(404, 'Esta inspeção ainda não possui uma revisão.')

    const revisao = await requisitarApi<RevisaoApi>(`revisoes-inspecao/${resumo.id}/`)
    const cadastro = revisao.snapshot_cadastro
    const categoria = cadastro.categoria?.nome ?? ''
    const checklist = await checklistService.buscarFormularioVersao(
      revisao.versao_checklist_id,
      categoria,
    )
    const evidencias = await requisitarApi<EvidenciaApi[]>(
      `revisoes-inspecao/${revisao.id}/evidencias/`,
    )
    const evidenciasPorResposta = new Map<string, EvidenciaApi[]>()
    for (const evidencia of evidencias) {
      const grupo = evidenciasPorResposta.get(evidencia.resposta_id) ?? []
      grupo.push(evidencia)
      evidenciasPorResposta.set(evidencia.resposta_id, grupo)
    }
    const frota =
      cadastro.equipamento?.frota ??
      cadastro.equipamento?.patrimonio ??
      cadastro.equipamento?.placa ??
      ''
    const respostas = Object.fromEntries(
      revisao.respostas.map((resposta) => {
        const anexos = evidenciasPorResposta.get(resposta.id) ?? []
        return [
          resposta.item_id,
          {
            id: resposta.id,
            respondidaEm: resposta.respondida_em,
            condicao: resposta.condicao,
            observacao: resposta.observacao,
            evidenciaIds: anexos.map((evidencia) => evidencia.id),
            evidenciaNome: anexos.map((evidencia) => evidencia.nome).join(', '),
          },
        ]
      }),
    )
    const editavel = revisao.status === 'RASCUNHO'
    return {
      inspecao: {
        id: inspecao.id,
        codigo: inspecao.codigo,
        equipamento: [frota, cadastro.fabricante?.nome, cadastro.modelo?.nome]
          .filter(Boolean)
          .join(' '),
        categoria,
        inspetor: cadastro.inspetor?.nome ?? '',
      },
      revisao: {
        id: revisao.id,
        numero: revisao.numero,
        status: revisao.status as DadosExecucaoChecklist['revisao']['status'],
        versaoLock: revisao.versao_lock,
        podeEditar: editavel,
      },
      checklist: {
        id: checklist.id,
        nome: checklist.nome,
        tipo: checklist.tipo,
        versao: checklist.versao,
        grupos: checklist.grupos,
      },
      respostas,
      pendencias: calcularPendencias(checklist.grupos, respostas),
    }
  },

  async salvar(
    revisaoId: string,
    versaoBase: number,
    respostas: Record<string, RespostaChecklist>,
    modoDemo = false,
  ) {
    if (modoDemo) {
      const inspecaoId = revisaoId.replace(/-revisao-1$/, '')
      const salvo = lerRascunho(inspecaoId)
      if (salvo.versaoLock !== versaoBase) {
        throw falha(
          409,
          'Este rascunho mudou em outra aba. Recarregue para conciliar as respostas.',
        )
      }
      const versaoLock = salvo.versaoLock + 1
      localStorage.setItem(chaveRascunho(inspecaoId), JSON.stringify({ versaoLock, respostas }))
      return { versaoLock }
    }
    const lote: RespostaApi[] = Object.entries(respostas)
      .filter(([, resposta]) => Boolean(resposta.condicao))
      .map(([itemId, resposta]) => ({
        id: resposta.id ?? crypto.randomUUID(),
        item_id: itemId,
        condicao: resposta.condicao,
        observacao: resposta.observacao,
        respondida_em: resposta.respondidaEm ?? new Date().toISOString(),
      }))
    if (!lote.length) return { versaoLock: versaoBase }
    const atualizada = await requisitarApi<{ versao_lock: number }>(
      `revisoes-inspecao/${revisaoId}/respostas/`,
      {
        method: 'PUT',
        body: JSON.stringify({ versao_base: versaoBase, respostas: lote }),
      },
    )
    return { versaoLock: atualizada.versao_lock }
  },

  async enviarEvidencia(
    revisaoId: string,
    itemId: string,
    arquivo: File,
    versaoBase: number,
    respostas: Record<string, RespostaChecklist>,
    modoDemo = false,
  ) {
    const resposta = respostas[itemId]
    if (!resposta?.condicao) {
      throw new Error('Selecione uma condição antes de anexar uma evidência.')
    }
    if (modoDemo) {
      const { versaoLock } = await this.salvar(revisaoId, versaoBase, respostas, true)
      const id = `local-${crypto.randomUUID()}`
      const inspecaoId = revisaoId.replace(/-revisao-1$/, '')
      const rascunho = lerRascunho(inspecaoId)
      const respostaAtual = rascunho.respostas[itemId] ?? { observacao: '' }
      rascunho.respostas = {
        ...rascunho.respostas,
        [itemId]: {
          ...respostaAtual,
          evidenciaIds: [...(respostaAtual.evidenciaIds ?? []), id],
          evidenciaNome: [respostaAtual.evidenciaNome, arquivo.name].filter(Boolean).join(', '),
        },
      }
      localStorage.setItem(chaveRascunho(inspecaoId), JSON.stringify(rascunho))
      return { id, nome: arquivo.name, versaoLock }
    }
    const { versaoLock: versaoSalva } = await this.salvar(revisaoId, versaoBase, respostas, false)
    if (!resposta.id) throw new Error('Não foi possível identificar a resposta salva.')
    const dados = new FormData()
    dados.append('arquivo', arquivo)
    dados.append('versao_base', String(versaoSalva))
    const evidencia = await requisitarApi<EvidenciaApi & { versao_lock: number }>(
      `revisoes-inspecao/${revisaoId}/respostas/${resposta.id}/evidencias/`,
      { method: 'POST', body: dados },
    )
    return {
      id: evidencia.id,
      nome: evidencia.nome,
      versaoLock: evidencia.versao_lock,
    }
  },
}
