import type { Equipamento } from '../../../equipamentos/api/domain'
import type { InspecaoLista } from '../../../inspecoes/api/domain'
import type { ModeloChecklist, RespostaChecklist } from '../../preenchimento/domain/dados'
import { falha } from '../application/erro-revisao'
import type { DadosExecucaoChecklist } from '../domain/dados'
import type { RepositorioExecucaoChecklist } from '../domain/execucao'
import { gravarRascunho, lerRascunho } from './rascunho-local'
import { evidenciasDaResposta, retirarEvidencia } from '../domain/evidencias'

export function criarExecucaoLocal(fontes: {
  inspecoes(): InspecaoLista[]
  equipamento(id: string): Equipamento | undefined
  modelo(categoria: string): ModeloChecklist | undefined
}): RepositorioExecucaoChecklist<File> {
  return {
    async carregar(inspecaoId: string): Promise<DadosExecucaoChecklist> {
      const inspecao = fontes.inspecoes().find((item) => item.id === inspecaoId)

      const equipamento = inspecao && fontes.equipamento(inspecao.equipamento_id)

      const modelo = equipamento && fontes.modelo(equipamento.categoria)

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
        pendencias: {},
      }
    },
    async salvar(
      revisaoId: string,
      versaoBase: number,
      respostas: Record<string, RespostaChecklist>,
    ) {
      const inspecaoId = revisaoId.replace(/-revisao-1$/, '')

      const salvo = lerRascunho(inspecaoId)

      if (salvo.versaoLock !== versaoBase) {
        throw falha(
          409,
          'Este rascunho mudou em outra aba. Recarregue para conciliar as respostas.',
        )
      }

      const versaoLock = salvo.versaoLock + 1

      gravarRascunho(inspecaoId, { versaoLock, respostas })

      return { versaoLock }
    },
    async enviarEvidencia(
      revisaoId: string,
      itemId: string,
      arquivo: File,
      versaoBase: number,
      respostas: Record<string, RespostaChecklist>,
    ) {
      const { versaoLock } = await this.salvar(revisaoId, versaoBase, respostas)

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
          evidencias: [...evidenciasDaResposta(respostaAtual), { id, nome: arquivo.name }],
        },
      }

      gravarRascunho(inspecaoId, rascunho)

      return { id, nome: arquivo.name, versaoLock }
    },
    async removerEvidencia(revisao, evidencia, versao) {
      const inspecaoId = revisao.replace(/-revisao-1$/, '')
      const rascunho = lerRascunho(inspecaoId)
      if (rascunho.versaoLock !== versao)
        throw falha(409, 'O rascunho mudou. Recarregue para conciliar.')
      const alvo = Object.entries(rascunho.respostas).find(([, resposta]) =>
        resposta.evidenciaIds?.includes(evidencia),
      )
      if (!alvo) throw falha(404, 'Evidência não encontrada neste rascunho.')
      rascunho.respostas = {
        ...rascunho.respostas,
        [alvo[0]]: retirarEvidencia(alvo[1], evidencia),
      }
      rascunho.versaoLock++
      gravarRascunho(inspecaoId, rascunho)
      return { versaoLock: rascunho.versaoLock }
    },
  }
}
