import { useEffect, useRef, useState } from 'react'
import { retificarChecklist } from '../../../../../app/composicao/revisoes-checklist'
import { statusDoErro } from '../../../../../lib/erros'
import type { PedidoRetificacao } from '../../domain/revisoes'
export function useRetificacaoChecklist(origemId: string, recarregar: () => Promise<void>) {
  const [aberto, definirAberto] = useState(false)
  const [motivo, definirMotivo] = useState('')
  const [enviando, definirEnviando] = useState(false)
  const [iniciada, definirIniciada] = useState(false)
  const [conflito, definirConflito] = useState(false)
  const [erro, definirErro] = useState('')
  const pedido = useRef<PedidoRetificacao | null>(null)
  const montado = useRef(true)
  const enviandoAtual = useRef(false)
  useEffect(() => {
    montado.current = true
    return () => {
      montado.current = false
    }
  }, [])
  function alterarMotivo(valor: string) {
    if (!pedido.current) definirMotivo(valor)
  }
  async function confirmar() {
    if (enviandoAtual.current || conflito || !motivo.trim()) return
    if (!pedido.current) pedido.current = { id: crypto.randomUUID(), origemId, motivo }
    enviandoAtual.current = true
    definirEnviando(true)
    definirIniciada(true)
    definirErro('')
    try {
      await retificarChecklist(pedido.current)
      if (montado.current) await recarregar()
    } catch (falha) {
      if (montado.current) {
        definirConflito(statusDoErro(falha) === 409)
        definirErro(falha instanceof Error ? falha.message : 'Falha ao retificar revisão.')
      }
    } finally {
      enviandoAtual.current = false
      if (montado.current) definirEnviando(false)
    }
  }
  return {
    aberto,
    abrir: () => definirAberto(true),
    fechar: () => {
      if (!pedido.current) definirAberto(false)
    },
    motivo,
    alterarMotivo,
    enviando,
    iniciada,
    conflito,
    erro,
    confirmar,
    recarregar,
  }
}
