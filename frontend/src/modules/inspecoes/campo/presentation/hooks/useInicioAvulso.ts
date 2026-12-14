import { useEffect, useRef, useState } from 'react'
import { agendaCentral } from '../../../../../app/composicao/agenda'
import { iniciarInspecaoAvulsa } from '../../../../../app/composicao/abertura-inspecao'
import type { EquipamentoAgenda, ModeloAgenda } from '../../../agenda/domain/dados'
import type { AberturaAvulsa, ReciboAberturaAvulsa } from '../../domain/abertura-avulsa'
import { ErroApi } from '../../../../../lib/erro-api'

export function useInicioAvulso(aoIniciar: (recibo: ReciboAberturaAvulsa) => void) {
  const [equipamentos, definirEquipamentos] = useState<EquipamentoAgenda[]>([])
  const [modelos, definirModelos] = useState<ModeloAgenda[]>([])
  const [equipamentoId, definirEquipamento] = useState('')
  const [checklistId, definirChecklist] = useState('')
  const [erro, definirErro] = useState('')
  const [carregando, definirCarregando] = useState(true)
  const [enviando, definirEnviando] = useState(false)
  const [comando, definirComando] = useState<AberturaAvulsa | null>(null)
  const [corrigivel, definirCorrigivel] = useState(false)
  const [tentativa, definirTentativa] = useState(0)
  const montado = useRef(true)
  const emAndamento = useRef(false)
  useEffect(() => {
    montado.current = true
    const controller = new AbortController()
    definirCarregando(true)
    void agendaCentral
      .referencias(controller.signal)
      .then((dados) => {
        if (!controller.signal.aborted) {
          definirEquipamentos(dados.equipamentos)
          definirErro('')
        }
      })
      .catch((falha: unknown) => {
        if (!controller.signal.aborted)
          definirErro(
            falha instanceof Error ? falha.message : 'Não foi possível consultar a frota.',
          )
      })
      .finally(() => {
        if (!controller.signal.aborted) definirCarregando(false)
      })
    return () => {
      montado.current = false
      controller.abort()
    }
  }, [tentativa])
  const equipamento = equipamentos.find((item) => item.id === equipamentoId)
  useEffect(() => {
    const controller = new AbortController()
    definirModelos([])
    definirChecklist('')
    if (!equipamento) return
    void agendaCentral
      .checklists(equipamento.id, equipamento.categoria, controller.signal)
      .then((itens) => {
        if (!controller.signal.aborted) definirModelos(itens)
      })
      .catch((falha: unknown) => {
        if (!controller.signal.aborted)
          definirErro(
            falha instanceof Error ? falha.message : 'Não foi possível consultar os checklists.',
          )
      })
    return () => controller.abort()
  }, [equipamento])
  async function iniciar() {
    if (emAndamento.current) return
    emAndamento.current = true
    definirEnviando(true)
    definirErro('')
    const pedido = comando ?? {
      id: crypto.randomUUID(),
      revisaoId: crypto.randomUUID(),
      equipamentoId,
      checklistVersionId: checklistId,
    }
    definirComando(pedido)
    try {
      const recibo = await iniciarInspecaoAvulsa(pedido)
      if (montado.current) aoIniciar(recibo)
    } catch (falha) {
      if (montado.current) {
        definirErro(falha instanceof Error ? falha.message : 'Não foi possível iniciar a inspeção.')
        definirCorrigivel(falha instanceof ErroApi && [400, 422].includes(falha.status))
      }
    } finally {
      emAndamento.current = false
      if (montado.current) definirEnviando(false)
    }
  }
  return {
    equipamentos,
    modelos,
    equipamentoId,
    checklistId,
    definirEquipamento,
    definirChecklist,
    erro,
    carregando,
    enviando,
    comando,
    corrigivel,
    iniciar,
    corrigir: () => {
      definirComando(null)
      definirErro('')
      definirCorrigivel(false)
    },
    atualizar: () => definirTentativa((atual) => atual + 1),
    localizar: (codigo: string) => {
      const item = equipamentos.find(
        (item) => item.id === codigo.trim() || item.qrToken === codigo.trim(),
      )
      if (!item) {
        definirErro('Código desconhecido nesta frente. Selecione o equipamento na lista.')
        return
      }
      definirErro('')
      definirEquipamento(item.id)
    },
  }
}
