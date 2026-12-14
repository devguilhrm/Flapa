import { useEffect, useRef, useState } from 'react'
import { agendaCentral } from '../../../../../app/composicao/agenda'
import type { Agendamento, ExecucaoProgramada, ModeloAgenda } from '../../domain/dados'

export function useInicioProgramado(programacaoId: string) {
  const [programacao, definirProgramacao] = useState<Agendamento | null>(null)
  const [execucao, definirExecucao] = useState<ExecucaoProgramada | null>(null)
  const [modelos, definirModelos] = useState<ModeloAgenda[]>([])
  const [checklist, definirChecklist] = useState('')
  const [erro, definirErro] = useState('')
  const [carregando, definirCarregando] = useState(true)
  const [enviando, definirEnviando] = useState(false)
  const [tentativa, definirTentativa] = useState(0)
  const consulta = useRef<AbortController | null>(null)
  const emAndamento = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    consulta.current = controller
    definirProgramacao(null)
    definirExecucao(null)
    definirModelos([])
    definirErro('')
    definirCarregando(true)

    async function carregar() {
      if (!programacaoId)
        throw new Error('Abra uma programação na sua agenda para iniciar a inspeção.')
      const [item, iniciada] = await Promise.all([
        agendaCentral.obter(programacaoId, controller.signal),
        agendaCentral.consultarExecucao(programacaoId, controller.signal),
      ])
      if (controller.signal.aborted) return
      definirProgramacao(item)
      definirExecucao(iniciada)
      definirChecklist(item.central?.checklistVersionId ?? '')
      if (!iniciada && !item.central?.checklistVersionId && item.equipamentoId) {
        const opcoes = await agendaCentral.checklists(
          item.equipamentoId,
          item.categoria,
          controller.signal,
        )
        if (!controller.signal.aborted) definirModelos(opcoes)
      }
    }
    void carregar()
      .catch((falha: unknown) => {
        if (!controller.signal.aborted)
          definirErro(
            falha instanceof Error ? falha.message : 'Não foi possível consultar a programação.',
          )
      })
      .finally(() => {
        if (!controller.signal.aborted) definirCarregando(false)
      })
    return () => controller.abort()
  }, [programacaoId, tentativa])

  async function iniciar() {
    if (!programacao || !checklist || emAndamento.current) return
    const controller = consulta.current
    emAndamento.current = true
    definirEnviando(true)
    definirErro('')
    try {
      const resultado = await agendaCentral.iniciar(programacao, checklist)
      if (!controller?.signal.aborted) definirExecucao(resultado)
    } catch (falha) {
      if (!controller?.signal.aborted)
        definirErro(falha instanceof Error ? falha.message : 'Não foi possível iniciar a inspeção.')
    } finally {
      emAndamento.current = false
      if (!controller?.signal.aborted) definirEnviando(false)
    }
  }

  return {
    programacao,
    execucao,
    modelos,
    checklist,
    definirChecklist,
    erro,
    carregando,
    enviando,
    iniciar,
    atualizar: () => definirTentativa((valor) => valor + 1),
  }
}
