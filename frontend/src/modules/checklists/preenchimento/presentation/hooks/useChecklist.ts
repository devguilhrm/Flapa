import { editorRespostas } from '../../../../../app/composicao/respostas-checklist'
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  modelosPreenchimento as checklistService,
  execucaoPreenchimento as execucaoChecklistService,
  persistenciaPreenchimento,
  cadastroEquipamentos as servicoEquipamentos,
} from '../../../../../app/composicao/preenchimento'

import { consultarInspecaoRascunhoChecklist } from '../../../../../app/composicao/checklist-consulta'
import { preferenciaModoChecklist } from '../../../../../app/composicao/checklists'
import type { DadosExecucaoChecklist } from '../../../../../app/composicao/execucao-checklist'
import type { CondicaoResposta, ModeloChecklist, RespostaChecklist } from '../../domain/dados'

export const rotulosResposta: Record<CondicaoResposta, string> = {
  CONFORME: 'Conforme',
  NAO_CONFORME: 'Não conforme',
  NAO_APLICAVEL: 'Não aplicável',
}

export function useChecklist() {
  const [parametros] = useSearchParams()
  const [modoDemo, definirModoDemo] = useState(preferenciaModoChecklist.carregar)
  const [dadosApi, definirDadosApi] = useState<DadosExecucaoChecklist | null>(null)
  const [carregandoApi, definirCarregandoApi] = useState(false)
  const [erroApi, definirErroApi] = useState('')

  useEffect(() => {
    const atualizarModo = (evento: Event) =>
      definirModoDemo((evento as CustomEvent<boolean>).detail)
    window.addEventListener('flapa:modo-checklist', atualizarModo)
    return () => window.removeEventListener('flapa:modo-checklist', atualizarModo)
  }, [])

  // Equipamentos e modelos
  const equipamentos = servicoEquipamentos.listar().filter((item) => item.ativo)
  const modelos = useMemo(() => checklistService.listarModelos(), [])

  const equipamentoSolicitado = parametros.get('equipamentoId')

  const equipamentoInicial = equipamentos.some((item) => item.id === equipamentoSolicitado)
    ? equipamentoSolicitado!
    : (equipamentos[0]?.id ?? '')

  // Estado do equipamento selecionado
  const [equipamentoId, definirEquipamentoId] = useState(equipamentoInicial)

  // Identificação do equipamento e modelo
  const equipamento = equipamentos.find((item) => item.id === equipamentoId)

  const modelo = modelos.find((item) => item.categoria === equipamento?.categoria)

  const modeloSeguro = modelo ?? modelos[0]
  const modeloDaTela: ModeloChecklist | null = modoDemo
    ? (modeloSeguro ?? null)
    : dadosApi
      ? {
          ...dadosApi.checklist,
          categoria: dadosApi.inspecao.categoria,
          status: 'PUBLICADO',
        }
      : null

  // Estados das respostas e avisos
  const [respostas, definirRespostas] = useState<Record<string, RespostaChecklist>>(() =>
    modeloSeguro && equipamentoId
      ? checklistService.buscarRascunho(modeloSeguro.id, equipamentoId)
      : {},
  )

  const [aviso, definirAviso] = useState('')

  useEffect(() => {
    if (modoDemo) {
      definirDadosApi(null)
      definirErroApi('')
      return
    }
    let ativo = true
    definirCarregandoApi(true)
    definirErroApi('')
    void (async () => {
      try {
        const inspecaoId = await consultarInspecaoRascunhoChecklist()
        const dados = await execucaoChecklistService.carregar(inspecaoId)
        if (ativo) {
          definirDadosApi(dados)
          definirRespostas(dados.respostas)
        }
      } catch (falha) {
        if (ativo)
          definirErroApi(
            falha instanceof Error
              ? falha.message
              : 'Não foi possível carregar o checklist da API.',
          )
      } finally {
        if (ativo) definirCarregandoApi(false)
      }
    })()
    return () => {
      ativo = false
    }
  }, [modoDemo])

  // Referências
  const referenciaAviso = useRef<HTMLParagraphElement>(null)

  // Itens e progresso
  const itens = useMemo(
    () => modeloDaTela?.grupos.flatMap((grupo) => grupo.itens) ?? [],
    [modeloDaTela],
  )

  const respondidos = itens.filter((item) => respostas[item.id]?.condicao).length
  const progresso = itens.length ? Math.round((respondidos / itens.length) * 100) : 0

  // Efeitos
  useEffect(() => {
    if (!modoDemo) return
    if (!modeloSeguro || !equipamentoId) {
      definirRespostas({})
      return
    }

    definirRespostas(checklistService.buscarRascunho(modeloSeguro.id, equipamentoId))
  }, [modoDemo, modeloSeguro, equipamentoId])

  // Atualização das respostas
  function atualizar(itemId: string, alteracao: Partial<RespostaChecklist>) {
    definirRespostas((atuais) => editorRespostas.atualizar(atuais, itemId, alteracao))

    definirAviso('')
  }

  // Anexo de evidências
  function anexar(itemId: string, evento: ChangeEvent<HTMLInputElement>) {
    if (operacaoPendente.current) return
    const arquivo = evento.target.files?.[0]

    if (!arquivo) return
    if (modoDemo || !dadosApi) {
      atualizar(itemId, { evidenciaNome: arquivo.name })
      return
    }
    const contexto = contextoOperacao.current
    operacaoPendente.current = true
    definirSalvando(true)
    definirErroSalvamento('')
    void execucaoChecklistService
      .enviarEvidencia(dadosApi.revisao.id, itemId, arquivo, dadosApi.revisao.versaoLock, respostas)
      .then((evidencia) => {
        if (contexto !== contextoOperacao.current) return
        if (contexto !== contextoOperacao.current) return
        definirDadosApi((atual) =>
          atual
            ? {
                ...atual,
                revisao: { ...atual.revisao, versaoLock: evidencia.versaoLock },
              }
            : atual,
        )
        definirRespostas((atuais) => ({
          ...atuais,
          [itemId]: {
            ...atuais[itemId],
            id: atuais[itemId]?.id ?? evidencia.respostaId,
            evidenciaIds: [...(atuais[itemId]?.evidenciaIds ?? []), evidencia.id],
            evidenciaNome: evidencia.nome,
          },
        }))
        definirAviso('Evidência enviada à API.')
      })
      .catch((falha) => {
        if (contexto === contextoOperacao.current)
          definirErroSalvamento(
            falha instanceof Error ? falha.message : 'Falha ao enviar evidência.',
          )
      })
      .finally(() => {
        if (contexto !== contextoOperacao.current) return
        operacaoPendente.current = false
        definirSalvando(false)
      })
  }

  // Salvamento de rascunho
  const [salvando, definirSalvando] = useState(false)
  const [erroSalvamento, definirErroSalvamento] = useState('')
  const operacaoPendente = useRef(false)
  const contextoOperacao = useRef(0)
  useEffect(() => {
    contextoOperacao.current += 1
    operacaoPendente.current = false
    definirSalvando(false)
    definirAviso('')
    return () => {
      contextoOperacao.current += 1
    }
  }, [modoDemo, equipamentoId])
  async function salvarRascunho() {
    if (operacaoPendente.current) return
    const contexto = contextoOperacao.current
    operacaoPendente.current = true
    definirSalvando(true)
    definirErroSalvamento('')
    try {
      if (!modoDemo && dadosApi) {
        const resultado = await persistenciaPreenchimento.salvar(
          dadosApi.revisao.id,
          dadosApi.revisao.versaoLock,
          respostas,
        )
        if (contexto !== contextoOperacao.current) return
        definirDadosApi((atual) =>
          atual
            ? {
                ...atual,
                revisao: { ...atual.revisao, versaoLock: resultado.versaoLock },
              }
            : atual,
        )
        definirAviso('Rascunho salvo na plataforma.')
      } else if (modoDemo && modeloSeguro && equipamentoId) {
        await persistenciaPreenchimento.salvarLocal(modeloSeguro.id, equipamentoId, respostas)
        if (contexto !== contextoOperacao.current) return
        definirAviso('Rascunho salvo neste navegador.')
      }
    } catch (erro) {
      if (contexto !== contextoOperacao.current) return
      definirErroSalvamento(erro instanceof Error ? erro.message : 'Falha ao salvar o rascunho.')
    } finally {
      if (contexto !== contextoOperacao.current) return
      operacaoPendente.current = false
      definirSalvando(false)
    }
  }

  function alterarModo(ativado: boolean) {
    preferenciaModoChecklist.salvar(ativado)
    definirModoDemo(ativado)
    window.dispatchEvent(new CustomEvent<boolean>('flapa:modo-checklist', { detail: ativado }))
    if (ativado) {
      definirRespostas(
        modeloSeguro && equipamentoId
          ? checklistService.buscarRascunho(modeloSeguro.id, equipamentoId)
          : {},
      )
      definirAviso('Modo demo ativado. Respostas serão salvas neste navegador.')
    }
  }

  return {
    salvando,
    erroSalvamento,
    equipamentos,
    equipamentoId,
    definirEquipamentoId,
    modelo: modeloDaTela,
    modoDemo,
    alterarModo,
    carregandoApi,
    erroApi,
    dadosApi,
    respostas,
    aviso,
    referenciaAviso,
    itens,
    respondidos,
    progresso,
    atualizar,
    anexar,
    salvarRascunho,
  }
}
