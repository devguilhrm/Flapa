import { requisitarApi } from '../../../../lib/api'
import type { ModeloChecklist, RespostaChecklist } from '../../preenchimento/domain/dados'
import { falha } from '../application/erro-revisao'
import type { DadosExecucaoChecklist } from '../domain/dados'
import type { RepositorioExecucaoChecklist } from '../domain/execucao'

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

export function criarExecucaoHttp(
  buscarFormulario: (id: string, categoria: string) => Promise<ModeloChecklist>,
): RepositorioExecucaoChecklist<File> {
  return {
    async carregar(inspecaoId: string): Promise<DadosExecucaoChecklist> {
      const inspecao = await requisitarApi<InspecaoApi>(`inspecoes/${inspecaoId}/`)

      const resumo = inspecao.revisao_atual

      if (!resumo) throw falha(404, 'Esta inspeção ainda não possui uma revisão.')

      const revisao = await requisitarApi<RevisaoApi>(`revisoes-inspecao/${resumo.id}/`)

      const cadastro = revisao.snapshot_cadastro

      const categoria = cadastro.categoria?.nome ?? ''

      const checklist = await buscarFormulario(revisao.versao_checklist_id, categoria)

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
        pendencias: {},
      }
    },
    async salvar(
      revisaoId: string,
      versaoBase: number,
      respostas: Record<string, RespostaChecklist>,
    ) {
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
    ) {
      const resposta = respostas[itemId]
      const respostaId = resposta.id ?? crypto.randomUUID()
      const loteIdentificado = { ...respostas, [itemId]: { ...resposta, id: respostaId } }
      const { versaoLock: versaoSalva } = await this.salvar(revisaoId, versaoBase, loteIdentificado)

      const dados = new FormData()

      dados.append('arquivo', arquivo)

      dados.append('versao_base', String(versaoSalva))

      const evidencia = await requisitarApi<EvidenciaApi & { versao_lock: number }>(
        `revisoes-inspecao/${revisaoId}/respostas/${respostaId}/evidencias/`,
        { method: 'POST', body: dados },
      )

      return {
        id: evidencia.id,
        respostaId,
        nome: evidencia.nome,
        versaoLock: evidencia.versao_lock,
      }
    },
  }
}
