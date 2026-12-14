import { useEffect, useRef, useState } from 'react'
import {
  baixarDocumentoConclusao,
  concluirChecklist,
  consultarClassificacoesConclusao,
} from '../../../../../app/composicao/conclusao-checklist'
import type {
  AnomaliaConclusao,
  ClassificacaoConclusao,
  DocumentoConclusao,
  PedidoConclusao,
} from '../../domain/conclusao'
import type { DadosExecucaoChecklist } from '../../domain/dados'
import type { RespostaChecklist } from '../../../preenchimento/domain/dados'

export function useConclusaoChecklist(
  dados: DadosExecucaoChecklist | null,
  respostas: Record<string, RespostaChecklist>,
  programacaoId?: string,
  recarregar?: () => Promise<void>,
) {
  const [aberto, definirAberto] = useState(false)
  const [anomalias, definirAnomalias] = useState<AnomaliaConclusao[]>([])
  const [componentes, definirComponentes] = useState<ClassificacaoConclusao[]>([])
  const [defeitos, definirDefeitos] = useState<ClassificacaoConclusao[]>([])
  const [carregandoCatalogo, definirCarregandoCatalogo] = useState(false)
  const [erroCatalogo, definirErroCatalogo] = useState('')
  const [concordou, definirConcordou] = useState(false)
  const [enviando, definirEnviando] = useState(false)
  const [iniciada, definirIniciada] = useState(false)
  const [erro, definirErro] = useState('')
  const [resultado, definirResultado] = useState<{
    documento: DocumentoConclusao
    atendida: boolean
  } | null>(null)
  const [baixando, definirBaixando] = useState(false)
  const [tentativaCatalogo, definirTentativaCatalogo] = useState(0)
  const pedido = useRef<PedidoConclusao | null>(null)
  const emAndamento = useRef(false)
  const montado = useRef(true)
  const urlDocumento = useRef<string | null>(null)
  const contexto = useRef(0)
  const revisaoAtiva = useRef<string | null>(null)
  const precisaClassificar = aberto && anomalias.some((anomalia) => !anomalia.existente)

  useEffect(() => {
    const id = dados?.revisao.id
    if (!id || id === revisaoAtiva.current) return
    revisaoAtiva.current = id
    contexto.current += 1
    pedido.current = null
    emAndamento.current = false
    definirAberto(false)
    definirAnomalias([])
    definirConcordou(false)
    definirIniciada(false)
    definirEnviando(false)
    definirErro('')
    definirResultado(null)
    definirComponentes([])
    definirDefeitos([])
    definirErroCatalogo('')
    definirCarregandoCatalogo(false)
    definirBaixando(false)
    if (urlDocumento.current) {
      URL.revokeObjectURL(urlDocumento.current)
      urlDocumento.current = null
    }
  }, [dados?.revisao.id])

  useEffect(() => {
    montado.current = true
    return () => {
      montado.current = false
      if (urlDocumento.current) URL.revokeObjectURL(urlDocumento.current)
    }
  }, [])

  useEffect(() => {
    if (!precisaClassificar) return
    const controller = new AbortController()
    definirCarregandoCatalogo(true)
    definirErroCatalogo('')
    void consultarClassificacoesConclusao(controller.signal)
      .then((catalogo) => {
        if (controller.signal.aborted) return
        definirComponentes(catalogo.componentes)
        definirDefeitos(catalogo.defeitos)
      })
      .catch((falha: unknown) => {
        if (!controller.signal.aborted)
          definirErroCatalogo(
            falha instanceof Error
              ? falha.message
              : 'Não foi possível consultar as classificações.',
          )
      })
      .finally(() => {
        if (!controller.signal.aborted) definirCarregandoCatalogo(false)
      })
    return () => controller.abort()
  }, [precisaClassificar, tentativaCatalogo])

  function abrir() {
    if (!dados) return
    definirAnomalias(
      dados.revisao.status === 'SELADA'
        ? []
        : Object.entries(respostas)
            .filter(([, resposta]) => resposta.condicao === 'NAO_CONFORME')
            .flatMap(([itemId, resposta]) => {
              const existentes =
                dados.anomaliasExistentes?.filter((anomalia) => anomalia.itemId === itemId) ?? []
              return existentes.length
                ? existentes
                : [
                    {
                      id: crypto.randomUUID(),
                      itemId,
                      componenteId: '',
                      tipoDefeitoId: '',
                      gravidade: '' as const,
                      descricao: resposta.observacao,
                    },
                  ]
            }),
    )
    definirConcordou(false)
    definirErro('')
    definirAberto(true)
  }

  function alterarAnomalia(
    id: string,
    alteracao: Partial<Omit<AnomaliaConclusao, 'id' | 'itemId'>>,
  ) {
    if (pedido.current) return
    definirAnomalias((atuais) =>
      atuais.map((item) => (item.id === id && !item.existente ? { ...item, ...alteracao } : item)),
    )
  }

  async function confirmar() {
    if (!dados || !concordou || emAndamento.current) return
    if (!pedido.current)
      pedido.current = {
        ordemId: dados.inspecao.id,
        revisaoId: dados.revisao.id,
        versaoBase: dados.revisao.versaoLock,
        selada: dados.revisao.status === 'SELADA',
        anomalias,
        intencao: 'Confirmo o conteúdo desta revisão e sua conclusão.',
        programacaoId,
      }
    const contextoEnviado = contexto.current
    const comando = pedido.current
    emAndamento.current = true
    definirIniciada(true)
    definirEnviando(true)
    definirErro('')
    try {
      const recebido = await concluirChecklist(comando)
      if (montado.current && contextoEnviado === contexto.current) definirResultado(recebido)
    } catch (falha) {
      if (montado.current && contextoEnviado === contexto.current)
        definirErro(
          falha instanceof Error ? falha.message : 'Não foi possível concluir a inspeção.',
        )
    } finally {
      if (contextoEnviado === contexto.current) {
        emAndamento.current = false
        if (montado.current) definirEnviando(false)
      }
    }
  }

  async function descartarClassificacao() {
    if (!recarregar || emAndamento.current) return
    definirEnviando(true)
    try {
      await recarregar()
      if (!montado.current) return
      pedido.current = null
      definirIniciada(false)
      definirAberto(false)
      definirErro('')
      definirConcordou(false)
    } finally {
      if (montado.current) definirEnviando(false)
    }
  }

  async function baixar() {
    if (!resultado || baixando) return
    const contextoBaixado = contexto.current
    definirBaixando(true)
    definirErro('')
    try {
      const bytes = await baixarDocumentoConclusao(resultado.documento.id)
      if (!montado.current || contextoBaixado !== contexto.current) return
      if (urlDocumento.current) URL.revokeObjectURL(urlDocumento.current)
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))
      urlDocumento.current = url
      const link = document.createElement('a')
      link.href = url
      link.download = `inspecao-${dados?.inspecao.codigo ?? resultado.documento.id}.pdf`
      link.click()
    } catch (falha) {
      if (montado.current && contextoBaixado === contexto.current)
        definirErro(falha instanceof Error ? falha.message : 'Não foi possível baixar o documento.')
    } finally {
      if (montado.current && contextoBaixado === contexto.current) definirBaixando(false)
    }
  }

  return {
    aberto,
    abrir,
    fechar: () => {
      if (!pedido.current) definirAberto(false)
    },
    anomalias,
    alterarAnomalia,
    componentes,
    defeitos,
    carregandoCatalogo,
    erroCatalogo,
    atualizarCatalogo: () => definirTentativaCatalogo((atual) => atual + 1),
    concordou,
    definirConcordou,
    enviando,
    iniciada,
    erro,
    resultado,
    confirmar,
    descartarClassificacao,
    baixar,
    baixando,
  }
}
