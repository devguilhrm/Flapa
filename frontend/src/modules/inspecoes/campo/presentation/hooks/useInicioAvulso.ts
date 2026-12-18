import { useEffect, useRef, useState } from 'react'
import { agendaCentral } from '../../../../../app/composicao/agenda'
import {
  iniciarInspecaoAvulsa,
  consultarAberturaPendente,
  corrigirAberturaPendente,
} from '../../../../../app/composicao/abertura-inspecao'
import type { EquipamentoAgenda, ModeloAgenda } from '../../../agenda/domain/dados'
import type { AberturaAvulsa, ReciboAberturaAvulsa } from '../../domain/abertura-avulsa'
import { ErroApi } from '../../../../../lib/erro-api'

const filtrosFrota = [
  { id: 'fabricanteId', nome: 'fabricante', rotulo: 'Fabricante' },
  { id: 'categoriaId', nome: 'categoria', rotulo: 'Categoria' },
  { id: 'modeloId', nome: 'modelo', rotulo: 'Modelo' },
] as const

type FiltroFrota = (typeof filtrosFrota)[number]['id']

export function useInicioAvulso(aoIniciar: (recibo: ReciboAberturaAvulsa) => void) {
  const [retomada] = useState(() => {
    try {
      return { registro: consultarAberturaPendente(), erro: '' }
    } catch (falha) {
      return {
        registro: null,
        erro:
          falha instanceof Error
            ? falha.message
            : 'Não foi possível recuperar a abertura anterior.',
      }
    }
  })
  const [equipamentos, definirEquipamentos] = useState<EquipamentoAgenda[]>([])
  const [modelos, definirModelos] = useState<ModeloAgenda[]>([])
  const [equipamentoId, definirEquipamento] = useState(
    retomada.registro?.comando.equipamentoId ?? '',
  )
  const [filtros, definirFiltros] = useState<Partial<Record<FiltroFrota, string>>>({})
  const [checklistId, definirChecklist] = useState(
    retomada.registro?.comando.checklistVersionId ?? '',
  )
  const [erro, definirErro] = useState(retomada.erro)
  const [carregando, definirCarregando] = useState(true)
  const [enviando, definirEnviando] = useState(false)
  const [comando, definirComando] = useState<AberturaAvulsa | null>(
    retomada.registro?.comando ?? null,
  )
  const [corrigivel, definirCorrigivel] = useState(retomada.registro?.rejeitada ?? false)
  const retomadaBloqueada = Boolean(retomada.erro)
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
          if (!retomadaBloqueada) definirErro('')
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
  const equipamento = equipamentos.find((item) => item.ativo && item.id === equipamentoId)
  let equipamentosFiltrados = equipamentos.filter((item) => item.ativo)
  const opcoes = filtrosFrota.map(({ id, nome, rotulo }) => {
    const valores = new Map<string, string>()
    for (const item of equipamentosFiltrados) {
      const valor = item[id]
      if (valor) valores.set(valor, item[nome])
    }
    const filtro = filtros[id] ?? ''
    if (filtro) equipamentosFiltrados = equipamentosFiltrados.filter((item) => item[id] === filtro)
    return { id, rotulo, filtro, valores: [...valores] }
  })

  function selecionarEquipamento(id: string) {
    definirErro('')
    if (id === equipamentoId) return
    definirChecklist('')
    definirModelos([])
    definirEquipamento(id)
  }
  useEffect(() => {
    const controller = new AbortController()
    definirModelos([])
    if (!comando) definirChecklist('')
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
  }, [equipamento, comando])
  async function iniciar() {
    if (
      retomadaBloqueada ||
      corrigivel ||
      emAndamento.current ||
      (!comando && (!equipamento || !checklistId))
    )
      return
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
    equipamentos: equipamentosFiltrados,
    modelos,
    equipamentoId,
    checklistId,
    definirEquipamento: selecionarEquipamento,
    opcoes,
    filtrarFrota: (id: FiltroFrota, valor: string) => {
      const indice = filtrosFrota.findIndex((campo) => campo.id === id)
      const anteriores = opcoes.slice(0, indice).map((campo) => [campo.id, campo.filtro])
      definirFiltros({ ...Object.fromEntries(anteriores), [id]: valor })
      selecionarEquipamento('')
    },
    definirChecklist,
    erro,
    carregando,
    enviando,
    comando,
    corrigivel,
    retomadaBloqueada,
    iniciar,
    corrigir: async () => {
      try {
        await corrigirAberturaPendente()
        if (!montado.current) return
        definirComando(null)
        definirErro('')
        definirCorrigivel(false)
      } catch (falha) {
        if (montado.current)
          definirErro(
            falha instanceof Error
              ? falha.message
              : 'Não foi possível liberar a abertura recusada.',
          )
      }
    },
    atualizar: () => definirTentativa((atual) => atual + 1),
    localizar: (codigo: string) => {
      const chave = codigo.trim()
      const item = equipamentos.find(
        (item) => chave && item.ativo && (item.id === chave || item.qrToken === chave),
      )
      if (!item) {
        definirEquipamento('')
        definirChecklist('')
        definirErro('Código desconhecido nesta frente. Selecione o equipamento na lista.')
        return
      }
      definirFiltros({})
      selecionarEquipamento(item.id)
    },
  }
}
