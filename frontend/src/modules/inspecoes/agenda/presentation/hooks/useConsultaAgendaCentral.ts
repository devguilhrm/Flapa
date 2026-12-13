import { useEffect, useState } from 'react'
import { agendaCentral } from '../../../../../app/composicao/agenda'
import { modoDemonstracao } from '../../../../../app/composicao/sessao'
import type { Agendamento, FiltroAgenda } from '../../domain/dados'

export function useConsultaAgendaCentral(filtro: FiltroAgenda, agora: Date) {
  const ativo = !modoDemonstracao()
  const [registros, definirRegistros] = useState<Agendamento[]>([])
  const [erro, definirErro] = useState('')
  const [carregando, definirCarregando] = useState(ativo)
  const [tentativa, definirTentativa] = useState(0)
  const { periodo, data, frente } = filtro
  const instante = agora.getTime()

  useEffect(() => {
    if (!ativo) return
    const controller = new AbortController()
    definirCarregando(true)
    definirErro('')
    definirRegistros([])

    void agendaCentral
      .listar({ periodo, data, frente }, new Date(instante), controller.signal)
      .then((itens) => {
        if (!controller.signal.aborted) definirRegistros(itens)
      })
      .catch((falha: unknown) => {
        if (!controller.signal.aborted)
          definirErro(
            falha instanceof Error ? falha.message : 'Não foi possível consultar a agenda.',
          )
      })
      .finally(() => {
        if (!controller.signal.aborted) definirCarregando(false)
      })

    return () => controller.abort()
  }, [ativo, periodo, data, frente, instante, tentativa])

  function confirmar(item: Agendamento) {
    definirRegistros((anteriores) => [
      ...anteriores.filter((anterior) => anterior.id !== item.id),
      item,
    ])
  }

  return {
    ativo,
    registros,
    erro,
    carregando,
    confirmar,
    atualizar: () => definirTentativa((anterior) => anterior + 1),
  }
}
