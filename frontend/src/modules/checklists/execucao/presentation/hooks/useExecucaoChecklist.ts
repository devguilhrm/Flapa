import { editorRespostas } from '../../../../../app/composicao/respostas-checklist'
import { calcularPendencias } from '../../domain/pendencias'
import { statusDoErro } from '../../../../../lib/erros'

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { useParams } from 'react-router-dom'
import { preferenciaModoChecklist } from '../../../../../app/composicao/checklists'
import {
  execucaoChecklistService,
  type DadosExecucaoChecklist,
  type EstadoSalvamento,
} from '../../../../../app/composicao/execucao-checklist'
import { preferenciasConfiguracao } from '../../../../../app/composicao/preferencias'
import type { RespostaChecklist } from '../../../preenchimento/domain/dados'

const ESPERA_AUTOSALVAMENTO_MS = 900

function autosalvamentoAtivo() {
  return preferenciasConfiguracao.carregar().salvarRascunhoAutomaticamente
}

export function useExecucaoChecklist() {
  const { inspecaoId = '' } = useParams()
  const [modoDemo, definirModoDemo] = useState(preferenciaModoChecklist.carregar)

  useEffect(() => {
    const atualizarModo = (evento: Event) =>
      definirModoDemo((evento as CustomEvent<boolean>).detail)
    window.addEventListener('flapa:modo-checklist', atualizarModo)
    return () => window.removeEventListener('flapa:modo-checklist', atualizarModo)
  }, [])

  const [dados, definirDados] = useState<DadosExecucaoChecklist | null>(null)

  const [respostas, definirRespostas] = useState<Record<string, RespostaChecklist>>({})

  const [estado, definirEstado] = useState<EstadoSalvamento>('Salvo')

  const [erro, definirErro] = useState('')

  const [recarregando, definirRecarregando] = useState(false)

  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)

  const respostaAtual = useRef(respostas)

  const salvando = useRef(false)

  const pendente = useRef(false)

  const conflitoAtivo = useRef(false)

  const versaoAtual = useRef(0)
  const leituraAtual = useRef(0)

  const carregar = useCallback(async () => {
    const leitura = ++leituraAtual.current
    if (temporizador.current) clearTimeout(temporizador.current)
    salvando.current = false
    pendente.current = false
    definirErro('')
    definirDados(null)
    definirRespostas({})
    try {
      const carregado = await execucaoChecklistService.carregar(inspecaoId, modoDemo)
      if (leitura !== leituraAtual.current) return
      definirDados(carregado)
      versaoAtual.current = carregado.revisao.versaoLock
      definirRespostas(carregado.respostas)
      respostaAtual.current = carregado.respostas
      conflitoAtivo.current = false
      definirEstado('Salvo')
    } catch (falha) {
      if (leitura !== leituraAtual.current) return
      definirErro(falha instanceof Error ? falha.message : 'Falha ao carregar a inspeção.')
    }
  }, [inspecaoId, modoDemo])

  useEffect(() => {
    void carregar()
    return () => {
      leituraAtual.current += 1
    }
  }, [carregar])
  useEffect(
    () => () => {
      if (temporizador.current) clearTimeout(temporizador.current)
    },
    [],
  )

  const salvar = useCallback(async () => {
    if (!dados?.revisao.podeEditar || conflitoAtivo.current) return
    if (salvando.current) {
      pendente.current = true
      return
    }
    const leitura = leituraAtual.current
    salvando.current = true
    definirEstado('Salvando')
    try {
      const resultado = await execucaoChecklistService.salvar(
        dados.revisao.id,
        versaoAtual.current,
        respostaAtual.current,
        modoDemo,
      )
      if (leitura !== leituraAtual.current) return
      versaoAtual.current = resultado.versaoLock
      definirDados((atual) =>
        atual
          ? { ...atual, revisao: { ...atual.revisao, versaoLock: resultado.versaoLock } }
          : atual,
      )
      definirErro('')
      definirEstado('Salvo')
    } catch (falha) {
      if (leitura !== leituraAtual.current) return
      const conflito = statusDoErro(falha) === 409
      conflitoAtivo.current = conflito
      definirEstado(conflito ? 'Conflito de versão' : 'Falha ao salvar')
      definirErro(falha instanceof Error ? falha.message : 'Falha ao salvar respostas.')
    } finally {
      if (leitura !== leituraAtual.current) return
      salvando.current = false
      if (pendente.current) {
        pendente.current = false
        if (!conflitoAtivo.current) void salvar()
      }
    }
  }, [dados, estado, modoDemo])

  function atualizar(itemId: string, alteracao: Partial<RespostaChecklist>) {
    const novas = editorRespostas.atualizar(respostaAtual.current, itemId, alteracao)
    respostaAtual.current = novas
    definirRespostas(novas)
    const autosalvar = autosalvamentoAtivo() && dados?.revisao.podeEditar
    definirEstado(autosalvar ? 'Salvando' : 'Alterações pendentes')
    if (autosalvar) {
      if (temporizador.current) clearTimeout(temporizador.current)
      temporizador.current = setTimeout(() => void salvar(), ESPERA_AUTOSALVAMENTO_MS)
    }
  }

  async function anexar(itemId: string, evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0]
    if (!arquivo || !dados) return
    const leitura = leituraAtual.current
    try {
      const evidencia = await execucaoChecklistService.enviarEvidencia(
        dados.revisao.id,
        itemId,
        arquivo,
        versaoAtual.current,
        respostaAtual.current,
        modoDemo,
      )
      if (leitura !== leituraAtual.current) return
      versaoAtual.current = evidencia.versaoLock
      definirDados((atual) =>
        atual
          ? { ...atual, revisao: { ...atual.revisao, versaoLock: evidencia.versaoLock } }
          : atual,
      )
      const atuais = respostaAtual.current[itemId] ?? { observacao: '' }
      const novas = {
        ...respostaAtual.current,
        [itemId]: {
          ...atuais,
          id: atuais.id ?? evidencia.respostaId,
          evidenciaIds: [...(atuais.evidenciaIds ?? []), evidencia.id],
          evidenciaNome: [atuais.evidenciaNome, evidencia.nome].filter(Boolean).join(', '),
        },
      }
      respostaAtual.current = novas
      definirRespostas(novas)
      definirEstado('Salvo')
      definirErro('')
    } catch (falha) {
      if (leitura !== leituraAtual.current) return
      const conflito = statusDoErro(falha) === 409
      conflitoAtivo.current = conflito
      definirEstado(conflito ? 'Conflito de versão' : 'Falha ao salvar')
      definirErro(falha instanceof Error ? falha.message : 'Falha ao enviar evidência.')
    }
  }

  const pendenciasPorItem = useMemo(
    () => calcularPendencias(dados?.checklist.grupos ?? [], respostas, 'edicao'),
    [dados, respostas],
  )

  const grupos = useMemo(
    () =>
      dados?.checklist.grupos.map((grupo) => {
        const respondidos = grupo.itens.filter((item) => respostas[item.id]?.condicao).length
        const pendentes = grupo.itens.flatMap((item) => pendenciasPorItem[item.id] ?? [])
        return { ...grupo, respondidos, total: grupo.itens.length, pendencias: pendentes }
      }) ?? [],
    [dados, respostas, pendenciasPorItem],
  )

  async function recarregarSemConflito() {
    definirRecarregando(true)
    await carregar()
    definirRecarregando(false)
  }

  function alterarModoDemo(ativado: boolean) {
    preferenciaModoChecklist.salvar(ativado)
    definirModoDemo(ativado)
    window.dispatchEvent(new CustomEvent<boolean>('flapa:modo-checklist', { detail: ativado }))
  }

  return {
    dados,
    respostas,
    estado,
    erro,
    grupos,
    pendenciasPorItem,
    atualizar,
    anexar,
    salvar,
    recarregarSemConflito,
    recarregando,
    modoDemo,
    alterarModoDemo,
  }
}
