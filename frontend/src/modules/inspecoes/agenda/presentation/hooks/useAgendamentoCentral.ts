import { useEffect, useRef, useState } from 'react'
import { agendaCentral } from '../../../../../app/composicao/agenda'
import { modoDemonstracao } from '../../../../../app/composicao/sessao'
import { instanteNoFuso } from '../../../../../lib/datetime'
import type { PedidoAgenda } from '../../application/agendar'
import type {
  Agendamento,
  EquipamentoAgenda,
  ModeloAgenda,
  ResponsavelAgenda,
} from '../../domain/dados'

export function useAgendamentoCentral(
  equipamentoId: string,
  edicao?: Agendamento,
  naoConformidadeId?: string,
) {
  const ativo = !modoDemonstracao()
  const [equipamentos, definirEquipamentos] = useState<EquipamentoAgenda[]>([])
  const [responsaveis, definirResponsaveis] = useState<ResponsavelAgenda[]>([])
  const [modelos, definirModelos] = useState<ModeloAgenda[]>([])
  const [erroConsulta, definirErroConsulta] = useState('')
  const [carregandoReferencias, definirCarregandoReferencias] = useState(ativo)
  const [carregandoModelos, definirCarregandoModelos] = useState(false)
  const [salvando, definirSalvando] = useState(false)
  const [idCriacao] = useState(() => crypto.randomUUID())
  const montado = useRef(true)
  const emAndamento = useRef(false)
  const categoria = equipamentos.find((item) => item.id === equipamentoId)?.categoria

  useEffect(() => {
    montado.current = true
    if (!ativo) return
    const controller = new AbortController()

    void agendaCentral
      .referencias(controller.signal)
      .then((referencias) => {
        if (controller.signal.aborted) return
        definirEquipamentos(referencias.equipamentos)
        definirResponsaveis(referencias.responsaveis)
        definirErroConsulta('')
      })
      .catch((falha: unknown) => {
        if (!controller.signal.aborted) {
          definirErroConsulta(
            falha instanceof Error ? falha.message : 'Não foi possível consultar as referências.',
          )
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) definirCarregandoReferencias(false)
      })

    return () => {
      montado.current = false
      controller.abort()
    }
  }, [ativo])

  useEffect(() => {
    if (!ativo || !equipamentoId || !categoria) return
    const controller = new AbortController()
    definirModelos([])
    definirCarregandoModelos(true)

    void agendaCentral
      .checklists(equipamentoId, categoria, controller.signal)
      .then((resultado) => {
        if (!controller.signal.aborted) {
          definirModelos(resultado)
          definirErroConsulta('')
        }
      })
      .catch((falha: unknown) => {
        if (!controller.signal.aborted) {
          definirErroConsulta(
            falha instanceof Error ? falha.message : 'Não foi possível consultar os checklists.',
          )
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) definirCarregandoModelos(false)
      })

    return () => controller.abort()
  }, [ativo, equipamentoId, categoria])

  async function salvar(pedido: PedidoAgenda, motivo: string): Promise<Agendamento | null> {
    if (emAndamento.current) return null
    emAndamento.current = true
    definirSalvando(true)

    try {
      const inicio = instanteNoFuso(`${pedido.data}T${pedido.hora}`)
      const fim = new Date(Date.parse(inicio) + pedido.duracao * 60000).toISOString()
      const programacao = {
        equipamentoId: pedido.equipamentoId,
        responsavelId: pedido.inspetor,
        checklistVersionId: pedido.modeloId,
        inicio,
        fim,
        operador: pedido.operador?.trim() ?? '',
      }
      if (edicao) {
        if (!motivo.trim()) throw new Error('Informe o motivo da reprogramação.')
        return await agendaCentral.reprogramar(edicao, { ...programacao, motivo: motivo.trim() })
      }
      return await agendaCentral.reservar({
        ...programacao,
        id: idCriacao,
        ...(naoConformidadeId ? { nonconformityId: naoConformidadeId } : {}),
      })
    } finally {
      emAndamento.current = false
      if (montado.current) definirSalvando(false)
    }
  }

  return {
    ativo,
    equipamentos,
    responsaveis,
    modelos,
    erroConsulta,
    carregando: carregandoReferencias || carregandoModelos,
    salvando,
    salvar,
  }
}
