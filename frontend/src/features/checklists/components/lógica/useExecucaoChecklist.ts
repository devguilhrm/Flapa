// ==========================================
// IMPORTAÇÕES
// ==========================================

import {
  execucaoChecklistService,
  type DadosExecucaoChecklist,
  type EstadoSalvamento,
} from '../../../../services/checklists/execucao'
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import type { RespostaChecklist } from '../../../../models/checklistsModel'
import { useParams } from 'react-router-dom'
import { preferenciaModoChecklist, preferenciasConfiguracao } from '../../../../app/composicao'

// ==========================================
// CONFIGURAÇÕES E CONSTANTES
// ==========================================

const ESPERA_AUTOSALVAMENTO_MS = 900

// ==========================================
// ÁREA DE AUTOSALVAMENTO
// ==========================================

function autosalvamentoAtivo() {
  return preferenciasConfiguracao.carregar().salvarRascunhoAutomaticamente
}

// ==========================================
// HOOK DE EXECUÇÃO DO CHECKLIST
// ==========================================

export function useExecucaoChecklist() {
  // ==========================================
  // ÁREA DE PARÂMETROS
  // ==========================================

  const { inspecaoId = '' } = useParams()
  const [modoDemo, definirModoDemo] = useState(preferenciaModoChecklist.carregar)

  useEffect(() => {
    const atualizarModo = (evento: Event) =>
      definirModoDemo((evento as CustomEvent<boolean>).detail)
    window.addEventListener('flapa:modo-checklist', atualizarModo)
    return () => window.removeEventListener('flapa:modo-checklist', atualizarModo)
  }, [])

  // ==========================================
  // ÁREA DE ESTADOS
  // ==========================================

  const [dados, definirDados] = useState<DadosExecucaoChecklist | null>(null)

  const [respostas, definirRespostas] = useState<Record<string, RespostaChecklist>>({})

  const [estado, definirEstado] = useState<EstadoSalvamento>('Salvo')

  const [erro, definirErro] = useState('')

  const [recarregando, definirRecarregando] = useState(false)

  // ==========================================
  // ÁREA DE REFERÊNCIAS
  // ==========================================

  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)

  const respostaAtual = useRef(respostas)

  const salvando = useRef(false)

  const pendente = useRef(false)

  const conflitoAtivo = useRef(false)

  const versaoAtual = useRef(0)

  // ==========================================
  // ÁREA DE CARREGAMENTO DOS DADOS
  // ==========================================

  const carregar = useCallback(async () => {
    definirErro('')
    definirDados(null)
    definirRespostas({})
    try {
      const carregado = await execucaoChecklistService.carregar(inspecaoId, modoDemo)
      definirDados(carregado)
      versaoAtual.current = carregado.revisao.versaoLock
      definirRespostas(carregado.respostas)
      respostaAtual.current = carregado.respostas
      conflitoAtivo.current = false
      definirEstado('Salvo')
    } catch (falha) {
      definirErro(falha instanceof Error ? falha.message : 'Falha ao carregar a inspeção.')
    }
  }, [inspecaoId, modoDemo])

  // ==========================================
  // ÁREA DE EFEITOS
  // ==========================================

  useEffect(() => {
    void carregar()
  }, [carregar])
  useEffect(
    () => () => {
      if (temporizador.current) clearTimeout(temporizador.current)
    },
    [],
  )

  // ==========================================
  // ÁREA DE SALVAMENTO DAS RESPOSTAS
  // ==========================================

  const salvar = useCallback(async () => {
    if (!dados?.revisao.podeEditar || conflitoAtivo.current) return
    if (salvando.current) {
      pendente.current = true
      return
    }
    salvando.current = true
    definirEstado('Salvando')
    try {
      const resultado = await execucaoChecklistService.salvar(
        dados.revisao.id,
        versaoAtual.current,
        respostaAtual.current,
        modoDemo,
      )
      versaoAtual.current = resultado.versaoLock
      definirDados((atual) =>
        atual
          ? { ...atual, revisao: { ...atual.revisao, versaoLock: resultado.versaoLock } }
          : atual,
      )
      definirErro('')
      definirEstado('Salvo')
    } catch (falha) {
      const conflito = (falha as { status?: number }).status === 409
      conflitoAtivo.current = conflito
      definirEstado(conflito ? 'Conflito de versão' : 'Falha ao salvar')
      definirErro(falha instanceof Error ? falha.message : 'Falha ao salvar respostas.')
    } finally {
      salvando.current = false
      if (pendente.current) {
        pendente.current = false
        if (!conflitoAtivo.current) void salvar()
      }
    }
  }, [dados, estado, modoDemo])

  // ==========================================
  // ÁREA DE ATUALIZAÇÃO DAS RESPOSTAS
  // ==========================================

  function atualizar(itemId: string, alteracao: Partial<RespostaChecklist>) {
    const anterior = respostaAtual.current[itemId]
    const novas = {
      ...respostaAtual.current,
      [itemId]: {
        ...anterior,
        observacao: anterior?.observacao ?? '',
        id: anterior?.id ?? crypto.randomUUID(),
        respondidaEm: new Date().toISOString(),
        ...alteracao,
      },
    }
    respostaAtual.current = novas
    definirRespostas(novas)
    const autosalvar = autosalvamentoAtivo() && dados?.revisao.podeEditar
    definirEstado(autosalvar ? 'Salvando' : 'Alterações pendentes')
    if (autosalvar) {
      if (temporizador.current) clearTimeout(temporizador.current)
      temporizador.current = setTimeout(() => void salvar(), ESPERA_AUTOSALVAMENTO_MS)
    }
  }

  // ==========================================
  // ÁREA DE ENVIO DE EVIDÊNCIAS
  // ==========================================

  async function anexar(itemId: string, evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0]
    if (!arquivo || !dados) return
    try {
      const evidencia = await execucaoChecklistService.enviarEvidencia(
        dados.revisao.id,
        itemId,
        arquivo,
        versaoAtual.current,
        respostaAtual.current,
        modoDemo,
      )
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
          evidenciaIds: [...(atuais.evidenciaIds ?? []), evidencia.id],
          evidenciaNome: [atuais.evidenciaNome, evidencia.nome].filter(Boolean).join(', '),
        },
      }
      respostaAtual.current = novas
      definirRespostas(novas)
      definirEstado('Salvo')
      definirErro('')
    } catch (falha) {
      const conflito = (falha as { status?: number }).status === 409
      conflitoAtivo.current = conflito
      definirEstado(conflito ? 'Conflito de versão' : 'Falha ao salvar')
      definirErro(falha instanceof Error ? falha.message : 'Falha ao enviar evidência.')
    }
  }

  // ==========================================
  // ÁREA DE VALIDAÇÃO E PENDÊNCIAS
  // ==========================================

  const pendenciasPorItem = useMemo(() => {
    const resultado: Record<string, string[]> = {}
    for (const grupo of dados?.checklist.grupos ?? [])
      for (const item of grupo.itens) {
        const resposta = respostas[item.id]
        const pendencias: string[] = []
        if (item.obrigatorio && !resposta?.condicao)
          pendencias.push('Resposta obrigatória não informada.')
        if (resposta?.condicao === 'NAO_CONFORME') {
          if (item.exigeObservacaoNc && !resposta.observacao.trim())
            pendencias.push('Observação obrigatória para não conformidade.')
          if (item.exigeEvidenciaNc && !resposta.evidenciaIds?.length)
            pendencias.push('Evidência obrigatória para não conformidade.')
        }
        if (pendencias.length) resultado[item.id] = pendencias
      }
    return resultado
  }, [dados, respostas])

  // ==========================================
  // ÁREA DE ORGANIZAÇÃO DOS GRUPOS
  // ==========================================

  const grupos = useMemo(
    () =>
      dados?.checklist.grupos.map((grupo) => {
        const respondidos = grupo.itens.filter((item) => respostas[item.id]?.condicao).length
        const pendentes = grupo.itens.flatMap((item) => pendenciasPorItem[item.id] ?? [])
        return { ...grupo, respondidos, total: grupo.itens.length, pendencias: pendentes }
      }) ?? [],
    [dados, respostas, pendenciasPorItem],
  )

  // ==========================================
  // ÁREA DE RECARREGAMENTO
  // ==========================================

  async function recarregarSemConflito() {
    definirRecarregando(true)
    await carregar()
    definirRecarregando(false)
  }

  // ==========================================
  // ÁREA DE RETORNO DO HOOK
  // ==========================================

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
