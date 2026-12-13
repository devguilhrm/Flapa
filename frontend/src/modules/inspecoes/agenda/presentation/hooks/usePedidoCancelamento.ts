import { useEffect, useRef, useState } from 'react'
import { agendaCentral } from '../../../../../app/composicao/agenda'
import type { Agendamento } from '../../domain/dados'

export function usePedidoCancelamento(
  registro: Agendamento,
  aoConfirmar: (registro: Agendamento) => void,
) {
  const [aberto, definirAberto] = useState(false)
  const [motivo, definirMotivo] = useState('')
  const [erro, definirErro] = useState('')
  const [enviando, definirEnviando] = useState(false)
  const pedidoId = useRef(crypto.randomUUID())
  const emAndamento = useRef(false)
  const montado = useRef(true)

  const pedidoAtual = registro.central?.pedidoCancelamento
  useEffect(() => {
    if (pedidoAtual?.state === 'REJECTED' && pedidoAtual.id === pedidoId.current) {
      pedidoId.current = crypto.randomUUID()
    }
  }, [pedidoAtual?.id, pedidoAtual?.state])

  useEffect(() => {
    montado.current = true
    return () => {
      montado.current = false
    }
  }, [registro.id])

  async function enviar() {
    if (emAndamento.current || !motivo.trim()) return
    emAndamento.current = true
    definirEnviando(true)
    definirErro('')

    try {
      const resultado = await agendaCentral.solicitarCancelamento(
        registro,
        pedidoId.current,
        motivo.trim(),
      )
      if (!montado.current) return
      aoConfirmar(resultado)
      definirAberto(false)
    } catch (falha) {
      if (montado.current) {
        definirErro(
          falha instanceof Error ? falha.message : 'Não foi possível enviar a solicitação.',
        )
      }
    } finally {
      emAndamento.current = false
      if (montado.current) definirEnviando(false)
    }
  }

  return {
    aberto,
    definirAberto,
    motivo,
    definirMotivo,
    erro,
    enviando,
    enviar,
  }
}
