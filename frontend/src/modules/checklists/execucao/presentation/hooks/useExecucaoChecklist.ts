import { editorRespostas } from '../../../../../app/composicao/respostas-checklist'
import { pendenciasDaExecucao } from '../../domain/pendencias'
import { statusDoErro } from '../../../../../lib/erros'

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { preferenciaModoChecklist } from '../../../../../app/composicao/checklists'
import {
  execucaoChecklistService,
  type DadosExecucaoChecklist,
  type EstadoSalvamento,
} from '../../../../../app/composicao/execucao-checklist'
import { preferenciasConfiguracao } from '../../../../../app/composicao/preferencias'
import type { RespostaChecklist } from '../../../preenchimento/domain/dados'
import { evidenciasDaResposta, retirarEvidencia } from '../../domain/evidencias'

import { registrarPreparacao } from '../../../../../app/composicao/preparacao-checklist'
import type { PedidoPreparacao, PreparacaoInspecao } from '../../domain/preparacao'

const ESPERA_AUTOSALVAMENTO_MS = 900

function autosalvamentoAtivo() {
  return preferenciasConfiguracao.carregar().salvarRascunhoAutomaticamente
}

export function useExecucaoChecklist(id?: string, central = false) {
  const parametros = useParams()
  const [consulta] = useSearchParams()
  const revisaoSelecionada = consulta.get('revisaoId') ?? undefined
  const inspecaoId = id ?? parametros.inspecaoId ?? ''
  const [modoLocal, definirModoDemo] = useState(preferenciaModoChecklist.carregar)
  const modoDemo = central ? false : modoLocal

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
  const [evidenciaOcupada, definirEvidenciaOcupada] = useState(false)

  const preparoPendente = useRef<PedidoPreparacao | null>(null)
  const [preparacaoBloqueada, definirPreparacaoBloqueada] = useState(false)

  const [recarregando, definirRecarregando] = useState(false)

  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)

  const respostaAtual = useRef(respostas)
  const respostasRecebidas = useRef(respostas)

  const salvando = useRef(false)

  const pendente = useRef(false)

  const conflitoAtivo = useRef(false)

  const versaoAtual = useRef(0)
  const leituraAtual = useRef(0)

  const carregar = useCallback(
    async (preservarEdicao = false) => {
      const leitura = ++leituraAtual.current
      if (temporizador.current) clearTimeout(temporizador.current)
      salvando.current = false
      pendente.current = false
      definirErro('')
      if (!preservarEdicao) {
        preparoPendente.current = null
        definirPreparacaoBloqueada(false)
        definirDados(null)
        definirRespostas({})
      }
      try {
        const carregado = revisaoSelecionada
          ? await execucaoChecklistService.carregar(inspecaoId, modoDemo, revisaoSelecionada)
          : await execucaoChecklistService.carregar(inspecaoId, modoDemo)
        if (leitura !== leituraAtual.current) return
        preparoPendente.current = null
        definirPreparacaoBloqueada(false)
        definirDados(carregado)
        versaoAtual.current = carregado.revisao.versaoLock
        definirRespostas(carregado.respostas)
        respostaAtual.current = carregado.respostas
        respostasRecebidas.current = carregado.respostas
        conflitoAtivo.current = false
        definirEstado('Salvo')
      } catch (falha) {
        if (leitura !== leituraAtual.current) return
        definirErro(falha instanceof Error ? falha.message : 'Falha ao carregar a inspeção.')
      }
    },
    [inspecaoId, modoDemo, revisaoSelecionada],
  )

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
    if (!dados?.revisao.podeEditar || conflitoAtivo.current || preparoPendente.current) return
    if (salvando.current) {
      pendente.current = true
      return
    }
    const leitura = leituraAtual.current
    const conteudoEnviado = respostaAtual.current
    salvando.current = true
    definirEstado('Salvando')
    try {
      const resultado = await execucaoChecklistService.salvar(
        dados.revisao.id,
        versaoAtual.current,
        conteudoEnviado,
        modoDemo,
      )
      if (leitura !== leituraAtual.current) return
      versaoAtual.current = resultado.versaoLock
      respostasRecebidas.current = conteudoEnviado
      definirDados((atual) =>
        atual
          ? {
              ...atual,
              continuidade: resultado.continuidade ?? atual.continuidade,
              revisao: { ...atual.revisao, versaoLock: resultado.versaoLock },
            }
          : atual,
      )
      definirErro('')
      definirEstado(respostaAtual.current === conteudoEnviado ? 'Salvo' : 'Alterações pendentes')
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
  }, [dados, modoDemo])

  function atualizar(itemId: string, alteracao: Partial<RespostaChecklist>) {
    if (preparoPendente.current) return
    const novas = editorRespostas.atualizar(respostaAtual.current, itemId, alteracao)
    respostaAtual.current = novas
    definirRespostas(novas)
    // A cópia preparada preserva edição mesmo quando o rascunho comum não é automático.
    const autosalvar =
      (dados?.continuidade?.local || autosalvamentoAtivo()) && dados?.revisao.podeEditar
    definirEstado(autosalvar ? 'Salvando' : 'Alterações pendentes')
    if (autosalvar) {
      if (temporizador.current) clearTimeout(temporizador.current)
      temporizador.current = setTimeout(() => void salvar(), ESPERA_AUTOSALVAMENTO_MS)
    }
  }

  async function anexar(itemId: string, evento: ChangeEvent<HTMLInputElement>) {
    const entrada = evento.target
    const arquivo = evento.target.files?.[0]
    if (!arquivo || !dados || salvando.current || conflitoAtivo.current || preparoPendente.current)
      return
    const leitura = leituraAtual.current
    const conteudoEnviado = respostaAtual.current
    salvando.current = true
    definirEvidenciaOcupada(true)
    if (temporizador.current) clearTimeout(temporizador.current)
    try {
      const evidencia = await execucaoChecklistService.enviarEvidencia(
        dados.revisao.id,
        itemId,
        arquivo,
        versaoAtual.current,
        conteudoEnviado,
        modoDemo,
      )
      if (leitura !== leituraAtual.current) return
      versaoAtual.current = evidencia.versaoLock
      definirDados((atual) =>
        atual
          ? {
              ...atual,
              continuidade: evidencia.continuidade ?? atual.continuidade,
              revisao: { ...atual.revisao, versaoLock: evidencia.versaoLock },
            }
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
          evidencias: [...evidenciasDaResposta(atuais), { id: evidencia.id, nome: evidencia.nome }],
        },
      }
      const alteradoDuranteEnvio = respostaAtual.current !== conteudoEnviado
      if (!alteradoDuranteEnvio) respostasRecebidas.current = novas
      respostaAtual.current = novas
      definirRespostas(novas)
      definirEstado(alteradoDuranteEnvio ? 'Alterações pendentes' : 'Salvo')
      definirErro('')
      entrada.value = ''
    } catch (falha) {
      if (leitura !== leituraAtual.current) return
      const conflito = statusDoErro(falha) === 409
      conflitoAtivo.current = conflito
      definirEstado(conflito ? 'Conflito de versão' : 'Falha ao salvar')
      definirErro(falha instanceof Error ? falha.message : 'Falha ao enviar evidência.')
    } finally {
      if (leitura === leituraAtual.current) {
        salvando.current = false
        definirEvidenciaOcupada(false)
        if (pendente.current && !conflitoAtivo.current) {
          pendente.current = false
          void salvar()
        }
      }
    }
  }

  async function removerEvidencia(item: string, evidencia: string, motivo: string) {
    if (
      !dados?.revisao.podeEditar ||
      salvando.current ||
      conflitoAtivo.current ||
      preparoPendente.current
    )
      return false
    const leitura = leituraAtual.current
    const conteudoInicial = respostaAtual.current
    salvando.current = true
    definirEvidenciaOcupada(true)
    if (temporizador.current) clearTimeout(temporizador.current)
    try {
      if (conteudoInicial !== respostasRecebidas.current) {
        const salvo = await execucaoChecklistService.salvar(
          dados.revisao.id,
          versaoAtual.current,
          conteudoInicial,
          modoDemo,
        )
        if (leitura !== leituraAtual.current) return false
        versaoAtual.current = salvo.versaoLock
        respostasRecebidas.current = conteudoInicial
        definirDados((atual) =>
          atual ? { ...atual, revisao: { ...atual.revisao, versaoLock: salvo.versaoLock } } : atual,
        )
      }
      const resultado = await execucaoChecklistService.removerEvidencia(
        dados.revisao.id,
        evidencia,
        versaoAtual.current,
        motivo,
        modoDemo,
      )
      if (leitura !== leituraAtual.current) return false
      const alteradoDuranteEnvio = respostaAtual.current !== conteudoInicial
      versaoAtual.current = resultado.versaoLock
      definirDados((atual) =>
        atual
          ? { ...atual, revisao: { ...atual.revisao, versaoLock: resultado.versaoLock } }
          : atual,
      )
      const novas = {
        ...respostaAtual.current,
        [item]: retirarEvidencia(respostaAtual.current[item], evidencia),
      }
      if (!alteradoDuranteEnvio) respostasRecebidas.current = novas
      respostaAtual.current = novas
      definirRespostas(novas)
      definirErro('')
      definirEstado(alteradoDuranteEnvio ? 'Alterações pendentes' : 'Salvo')
      return true
    } catch (falha) {
      if (leitura !== leituraAtual.current) return false
      const conflito = statusDoErro(falha) === 409
      conflitoAtivo.current = conflito
      definirEstado(conflito ? 'Conflito de versão' : 'Falha ao salvar')
      definirErro(falha instanceof Error ? falha.message : 'Falha ao retirar evidência.')
      return false
    } finally {
      if (leitura === leituraAtual.current) {
        salvando.current = false
        definirEvidenciaOcupada(false)
        if (pendente.current && !conflitoAtivo.current) {
          pendente.current = false
          void salvar()
        }
      }
    }
  }

  async function salvarPreparacao(id: string, conteudo: PreparacaoInspecao) {
    if (!dados?.revisao.podeEditar || salvando.current || conflitoAtivo.current) return false
    const leitura = leituraAtual.current
    salvando.current = true
    definirEvidenciaOcupada(true)
    if (temporizador.current) clearTimeout(temporizador.current)
    try {
      if (!preparoPendente.current && respostaAtual.current !== respostasRecebidas.current) {
        const enviadas = respostaAtual.current
        const salvas = await execucaoChecklistService.salvar(
          dados.revisao.id,
          versaoAtual.current,
          enviadas,
          modoDemo,
        )
        if (leitura !== leituraAtual.current) return false
        versaoAtual.current = salvas.versaoLock
        respostasRecebidas.current = enviadas
      }
      if (!preparoPendente.current)
        preparoPendente.current = {
          id,
          revisaoId: dados.revisao.id,
          versaoBase: versaoAtual.current,
          conteudo,
        }
      definirPreparacaoBloqueada(true)
      const resultado = await registrarPreparacao(preparoPendente.current)
      if (leitura !== leituraAtual.current) return false
      versaoAtual.current = resultado.versao
      definirDados((atual) =>
        atual
          ? {
              ...atual,
              preparacao: conteudo,
              continuidade: resultado.continuidade ?? atual.continuidade,
              revisao: { ...atual.revisao, versaoLock: resultado.versao },
            }
          : atual,
      )
      preparoPendente.current = null
      definirPreparacaoBloqueada(false)
      definirErro('')
      definirEstado(
        respostaAtual.current === respostasRecebidas.current ? 'Salvo' : 'Alterações pendentes',
      )
      return true
    } catch (falha) {
      if (leitura !== leituraAtual.current) return false
      const status = statusDoErro(falha)
      if (status === 400 || status === 422) {
        preparoPendente.current = null
        definirPreparacaoBloqueada(false)
      }
      const conflito = status === 409
      conflitoAtivo.current = conflito
      definirEstado(conflito ? 'Conflito de versão' : 'Falha ao salvar')
      definirErro(falha instanceof Error ? falha.message : 'Falha ao salvar preparação.')
      throw falha
    } finally {
      if (leitura === leituraAtual.current) {
        salvando.current = false
        definirEvidenciaOcupada(false)
        if (pendente.current && !conflitoAtivo.current && !preparoPendente.current) {
          pendente.current = false
          void salvar()
        }
      }
    }
  }

  const pendenciasPorItem = useMemo(
    () => pendenciasDaExecucao(dados, respostas, modoDemo),
    [dados, respostas, modoDemo],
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
    await carregar(true)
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
    removerEvidencia,
    evidenciaOcupada,
    salvar,
    salvarPreparacao,
    preparacaoBloqueada,
    recarregarSemConflito,
    recarregando,
    modoDemo,
    alterarModoDemo,
  }
}
