import { useEffect, useRef, useState } from 'react'
import { agendaCentral } from '../../../../../app/composicao/agenda'
import type { Agendamento } from '../../domain/dados'

export function useCancelamentoProgramacao(
  item: Agendamento,
  aoConfirmar: (item: Agendamento) => void,
) {
  const [motivo, definirMotivo] = useState('')
  const [erro, definirErro] = useState('')
  const [enviando, definirEnviando] = useState(false)
  const emAndamento = useRef(false)
  const montado = useRef(true)

  useEffect(() => {
    montado.current = true
    return () => {
      montado.current = false
    }
  }, [])

  async function confirmar(acao: 'cancelar' | 'aprovar' | 'recusar' = 'cancelar') {
    if (emAndamento.current || !motivo.trim()) return
    emAndamento.current = true
    definirEnviando(true)
    definirErro('')
    try {
      const resultado =
        acao === 'cancelar'
          ? await agendaCentral.cancelar(item, motivo.trim())
          : await agendaCentral.decidirCancelamento(item, acao === 'aprovar', motivo.trim())
      if (montado.current) aoConfirmar(resultado)
    } catch (falha) {
      if (montado.current)
        definirErro(
          falha instanceof Error ? falha.message : 'Não foi possível registrar a decisão.',
        )
    } finally {
      emAndamento.current = false
      if (montado.current) definirEnviando(false)
    }
  }

  return { motivo, definirMotivo, erro, enviando, confirmar }
}
