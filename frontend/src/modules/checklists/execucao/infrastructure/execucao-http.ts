import { requisitarApi } from '../../../../lib/api'
import type { RespostaChecklist } from '../../preenchimento/domain/dados'
import { falha } from '../application/erro-revisao'
import type { DadosExecucaoChecklist } from '../domain/dados'
import type { RepositorioExecucaoChecklist } from '../domain/execucao'
import {
  converterIdentificacaoInspecao,
  converterHistoricoRevisoes,
  converterAnomaliaPreservada,
  type HistoricoRevisoesDto,
  type AnomaliaPreservadaDto,
  type OrdemExecucaoDto,
} from './api/inspecao'

import { converterPreparacao, type PreparacaoDto } from './api/preparacao'

type Condition = 'CONFORMING' | 'NONCONFORMING' | 'NOT_APPLICABLE'
type RevisionDto = {
  id: string
  checklistVersionId: string
  version: number
  status: 'DRAFT' | 'SEALED'
  responses: { itemId: string; condition: Condition; observation: string | null }[]
}
type ContentDto = {
  meterConfiguration?: DadosExecucaoChecklist['configuracaoMedidores']
  findings?: AnomaliaPreservadaDto[]
  preparation?: PreparacaoDto | null
  checklist: { id: string; number: number; name: string }
  items: {
    id: string
    grupo_id: string
    codigo: string
    descricao: string
    instrucao?: string | null
    ordem: number
    obrigatorio: boolean
    permite_nao_aplicavel: boolean
    exige_observacao_nao_conformidade: boolean
    exige_evidencia_nao_conformidade: boolean
    group_title: string
  }[]
  evidence: { id: string; itemId: string; name: string }[]
}

export function criarExecucaoHttp(): RepositorioExecucaoChecklist<File> {
  return {
    async carregar(
      inspecaoId: string,
      revisaoSelecionada?: string,
    ): Promise<DadosExecucaoChecklist> {
      const order = await requisitarApi<OrdemExecucaoDto>(`service-orders/${inspecaoId}`)
      const history = await requisitarApi<HistoricoRevisoesDto>(
        `service-orders/${inspecaoId}/history`,
      )
      const latest = history.revisions.reduce<
        HistoricoRevisoesDto['revisions'][number] | undefined
      >(
        (latest, revision) => (!latest || revision.number > latest.number ? revision : latest),
        undefined,
      )
      const summary = revisaoSelecionada
        ? history.revisions.find((revisao) => revisao.id === revisaoSelecionada)
        : latest
      if (!summary)
        throw falha(
          404,
          revisaoSelecionada
            ? 'Esta revisão não pertence ao histórico desta inspeção.'
            : 'Esta inspeção ainda não possui uma revisão.',
        )
      const path = `service-orders/revisions/${summary.id}`
      const [revision, content, pending] = await Promise.all([
        requisitarApi<RevisionDto>(path),
        requisitarApi<ContentDto>(`${path}/content`),
        requisitarApi<Record<string, string[]>>(`${path}/pending`),
      ])
      let findings = content.findings ?? []
      if (revision.status === 'DRAFT' && summary.sourceRevisionId && !findings.length) {
        const source = await requisitarApi<Pick<ContentDto, 'findings'>>(
          `service-orders/revisions/${summary.sourceRevisionId}/content`,
        )
        findings = source.findings ?? []
      }
      const groups = new Map<string, DadosExecucaoChecklist['checklist']['grupos'][number]>()
      for (const item of content.items) {
        let group = groups.get(item.grupo_id)
        if (!group) {
          group = { id: item.grupo_id, titulo: item.group_title, itens: [] }
          groups.set(item.grupo_id, group)
        }
        group.itens.push({
          id: item.id,
          grupo_id: item.grupo_id,
          codigo: item.codigo,
          descricao: item.descricao,
          instrucao: item.instrucao ?? '',
          obrigatorio: item.obrigatorio,
          permiteNa: item.permite_nao_aplicavel,
          exigeObservacaoNc: item.exige_observacao_nao_conformidade,
          exigeEvidenciaNc: item.exige_evidencia_nao_conformidade,
        })
      }
      const conditions = {
        CONFORMING: 'CONFORME',
        NONCONFORMING: 'NAO_CONFORME',
        NOT_APPLICABLE: 'NAO_APLICAVEL',
      } as const
      const respostas = Object.fromEntries(
        revision.responses.map((answer) => {
          const files = content.evidence.filter((file) => file.itemId === answer.itemId)
          return [
            answer.itemId,
            {
              condicao: conditions[answer.condition],
              observacao: answer.observation ?? '',
              evidenciaIds: files.map((file) => file.id),
              evidenciaNome: files.map((file) => file.name).join(', '),
              evidencias: files.map((file) => ({ id: file.id, nome: file.name })),
            },
          ]
        }),
      )
      const cancelled = order.status === 'CANCELLED'
      return {
        inspecao: converterIdentificacaoInspecao(order),
        revisoes: converterHistoricoRevisoes(history),
        anomaliasExistentes: findings.map(converterAnomaliaPreservada),
        configuracaoMedidores: content.meterConfiguration,
        preparacao: content.preparation ? converterPreparacao(content.preparation) : undefined,
        revisao: {
          id: revision.id,
          numero: summary.number,
          status: cancelled ? 'CANCELADA' : revision.status === 'DRAFT' ? 'RASCUNHO' : 'SELADA',
          versaoLock: revision.version,
          podeEditar: !cancelled && !revisaoSelecionada && revision.status === 'DRAFT',
          historica: Boolean(revisaoSelecionada),
          podeRetificar:
            !cancelled &&
            !revisaoSelecionada &&
            summary.id === latest?.id &&
            revision.status === 'SEALED',
        },
        checklist: {
          id: content.checklist.id,
          nome: content.checklist.name,
          tipo: '',
          versao: content.checklist.number,
          grupos: [...groups.values()],
        },
        respostas,
        pendencias: pending,
      }
    },
    async salvar(
      revisaoId: string,
      versaoBase: number,
      respostas: Record<string, RespostaChecklist>,
    ) {
      const conditions = {
        CONFORME: 'CONFORMING',
        NAO_CONFORME: 'NONCONFORMING',
        NAO_APLICAVEL: 'NOT_APPLICABLE',
      } as const
      const responses = Object.entries(respostas).flatMap(([itemId, resposta]) =>
        resposta.condicao
          ? [{ itemId, condition: conditions[resposta.condicao], observation: resposta.observacao }]
          : [],
      )
      if (!responses.length) return { versaoLock: versaoBase }
      const atualizada = await requisitarApi<{ version: number }>(
        `service-orders/revisions/${revisaoId}/answers`,
        { method: 'POST', body: JSON.stringify({ expectedVersion: versaoBase, responses }) },
      )
      return { versaoLock: atualizada.version }
    },
    async removerEvidencia(revisao, evidencia, versao, motivo) {
      const resultado = await requisitarApi<{ version: number }>(
        `service-orders/revisions/${revisao}/evidence/${evidencia}/remove`,
        { method: 'POST', body: JSON.stringify({ expectedVersion: versao, reason: motivo }) },
      )
      return { versaoLock: resultado.version }
    },
    async enviarEvidencia(
      revisaoId: string,
      itemId: string,
      arquivo: File,
      versaoBase: number,
      respostas: Record<string, RespostaChecklist>,
    ) {
      const { versaoLock } = await this.salvar(revisaoId, versaoBase, respostas)
      const id = crypto.randomUUID()
      const dados = new FormData()
      dados.append('id', id)
      dados.append('expectedVersion', String(versaoLock))
      dados.append('file', arquivo)
      const revisao = await requisitarApi<{ version: number }>(
        `service-orders/revisions/${revisaoId}/items/${itemId}/evidence`,
        { method: 'POST', body: dados },
      )
      return { id, nome: arquivo.name, versaoLock: revisao.version }
    },
  }
}
