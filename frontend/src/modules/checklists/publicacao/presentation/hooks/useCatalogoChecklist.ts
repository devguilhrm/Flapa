import { useEffect, useRef, useState } from 'react'
import {
  catalogoChecklist,
  publicarChecklist,
} from '../../../../../app/composicao/publicacao-checklist'
import type {
  PaginaCatalogo,
  PublicacaoChecklist,
  VersaoCatalogo,
  RascunhoDefinicao,
} from '../../domain/catalogo'
import { validarPublicacaoChecklist } from '../../application/publicar'
import { statusDoErro } from '../../../../../lib/erros'

function pergunta() {
  return {
    id: crypto.randomUUID(),
    code: '',
    description: '',
    required: true,
    allowsNotApplicable: false,
    observationRequired: true,
    evidenceRequired: false,
  }
}
function grupo() {
  return { id: crypto.randomUUID(), title: '', items: [pergunta()] }
}
function novo(): PublicacaoChecklist {
  return {
    modelId: crypto.randomUUID(),
    versionId: crypto.randomUUID(),
    categoryId: '',
    name: '',
    groups: [grupo()],
  }
}

export function useCatalogoChecklist() {
  const [busca, definirBusca] = useState('')
  const [categoria, definirCategoria] = useState('')
  const [filtro, definirFiltro] = useState({ busca: '', categoria: '', offset: 0 })
  const [tentativa, definirTentativa] = useState(0)
  const [pagina, definirPagina] = useState<PaginaCatalogo>({
    itens: [],
    total: 0,
    temProxima: false,
  })
  const [categorias, definirCategorias] = useState<{ id: string; nome: string }[]>([])
  const [carregando, definirCarregando] = useState(true)
  const [erroConsulta, definirErroConsulta] = useState('')
  const [erro, definirErro] = useState('')
  const [aviso, definirAviso] = useState('')
  const [detalhe, definirDetalhe] = useState<VersaoCatalogo | null>(null)
  const [formulario, definirFormulario] = useState<PublicacaoChecklist | null>(null)
  const [congelado, definirCongelado] = useState(false)
  const [enviando, definirEnviando] = useState(false)
  const [publicacaoRejeitada, definirPublicacaoRejeitada] = useState(false)
  const [rascunhos, definirRascunhos] = useState<RascunhoDefinicao[]>([])
  const [versaoRascunho, definirVersaoRascunho] = useState(0)
  const [idRascunho, definirIdRascunho] = useState('')
  const [rascunhoPendente, definirRascunhoPendente] = useState(false)
  const [modeloFixo, definirModeloFixo] = useState(false)
  const [conflitoRascunho, definirConflitoRascunho] = useState(false)
  const [comparacao, definirComparacao] = useState<RascunhoDefinicao | null>(null)
  const envioRascunho = useRef<{
    id: string
    version: number
    definition: PublicacaoChecklist
  } | null>(null)
  const comando = useRef<PublicacaoChecklist | null>(null)
  const montado = useRef(true)
  const consultaDetalhe = useRef<AbortController | null>(null)
  const ocupado = useRef(false)
  useEffect(() => {
    montado.current = true
    return () => {
      montado.current = false
      consultaDetalhe.current?.abort()
    }
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    definirCarregando(true)
    definirErroConsulta('')
    Promise.all([
      catalogoChecklist.listar(filtro.busca, filtro.categoria, filtro.offset, controller.signal),
      catalogoChecklist.categorias(controller.signal),
      catalogoChecklist.rascunhos(controller.signal),
    ])
      .then(([resultado, referencias, salvos]) => {
        if (!controller.signal.aborted) {
          definirPagina(resultado)
          definirCategorias(referencias)
          definirRascunhos(salvos)
        }
      })
      .catch((falha: unknown) => {
        if (!controller.signal.aborted)
          definirErroConsulta(
            falha instanceof Error ? falha.message : 'Falha ao consultar catálogo.',
          )
      })
      .finally(() => {
        if (!controller.signal.aborted) definirCarregando(false)
      })
    return () => controller.abort()
  }, [filtro, tentativa])
  async function consultar(id: string) {
    consultaDetalhe.current?.abort()
    const controller = new AbortController()
    consultaDetalhe.current = controller
    definirErro('')
    definirDetalhe(null)
    try {
      const versao = await catalogoChecklist.consultar(id, controller.signal)
      if (!controller.signal.aborted) definirDetalhe(versao)
    } catch (falha) {
      if (!controller.signal.aborted)
        definirErro(falha instanceof Error ? falha.message : 'Falha ao consultar versão.')
    }
  }
  function editar(alterar: (atual: PublicacaoChecklist) => PublicacaoChecklist) {
    if (!comando.current && !envioRascunho.current) {
      definirFormulario((atual) => (atual ? alterar(atual) : atual))
      definirErro('')
    }
  }
  function abrir(origem?: VersaoCatalogo) {
    if (comando.current || envioRascunho.current) return
    definirIdRascunho(crypto.randomUUID())
    definirVersaoRascunho(0)
    definirModeloFixo(Boolean(origem))
    definirPublicacaoRejeitada(false)
    definirConflitoRascunho(false)
    definirComparacao(null)
    definirFormulario(
      origem
        ? {
            modelId: origem.modelId,
            versionId: crypto.randomUUID(),
            categoryId: origem.categoryId,
            name: origem.name,
            groups: origem.groups.map((item) => ({
              ...item,
              id: crypto.randomUUID(),
              items: item.items.map((pergunta) => ({ ...pergunta, id: crypto.randomUUID() })),
            })),
          }
        : novo(),
    )
    definirCongelado(false)
    definirErro('')
    definirAviso('')
  }
  async function publicar() {
    if (!formulario || ocupado.current || envioRascunho.current) return
    ocupado.current = true
    definirEnviando(true)
    definirErro('')
    const pedido = comando.current ?? {
      ...formulario,
      groups: formulario.groups.map((grupo) => ({
        ...grupo,
        items: grupo.items.map((item) => ({ ...item, observationRequired: true })),
      })),
    }
    try {
      validarPublicacaoChecklist(pedido)
      await publicarChecklistComCongelamento(pedido)
      if (montado.current) {
        comando.current = null
        definirFormulario(null)
        definirCongelado(false)
        definirAviso('Versão publicada no servidor.')
        definirTentativa((valor) => valor + 1)
      }
    } catch (falha) {
      if (montado.current) {
        definirPublicacaoRejeitada([400, 422].includes(statusDoErro(falha) ?? 0))
        definirErro(falha instanceof Error ? falha.message : 'Falha ao publicar versão.')
      }
    } finally {
      ocupado.current = false
      if (montado.current) definirEnviando(false)
    }
  }
  async function publicarChecklistComCongelamento(pedido: PublicacaoChecklist) {
    // O snapshot é conservado também quando a resposta central se perde.
    comando.current = pedido
    definirCongelado(true)
    await publicarChecklist(pedido)
  }
  async function salvarRascunho() {
    if (!formulario || ocupado.current || comando.current || conflitoRascunho) return
    ocupado.current = true
    definirEnviando(true)
    definirErro('')
    const pedido = envioRascunho.current ?? {
      id: idRascunho,
      version: versaoRascunho,
      definition: structuredClone(formulario),
    }
    envioRascunho.current = pedido
    definirRascunhoPendente(true)
    definirCongelado(true)
    try {
      const salvo = await catalogoChecklist.salvarRascunho(
        pedido.id,
        pedido.version,
        pedido.definition,
      )
      if (montado.current) {
        envioRascunho.current = null
        definirRascunhoPendente(false)
        definirCongelado(false)
        definirVersaoRascunho(salvo.version)
        definirAviso('Rascunho salvo no servidor.')
        definirTentativa((valor) => valor + 1)
      }
    } catch (falha) {
      if (montado.current) {
        definirConflitoRascunho(statusDoErro(falha) === 409)
        definirErro(falha instanceof Error ? falha.message : 'Falha ao salvar rascunho.')
      }
    } finally {
      ocupado.current = false
      if (montado.current) definirEnviando(false)
    }
  }
  function retomar(salvo: RascunhoDefinicao) {
    if (comando.current || envioRascunho.current || ocupado.current) return
    definirIdRascunho(salvo.id)
    definirVersaoRascunho(salvo.version)
    definirFormulario(structuredClone(salvo.definition))
    definirModeloFixo(false)
    definirCongelado(false)
    definirConflitoRascunho(false)
    definirComparacao(null)
    definirErro('')
    definirAviso('')
  }
  async function compararRascunho() {
    if (ocupado.current) return
    ocupado.current = true
    definirEnviando(true)
    try {
      const central = await catalogoChecklist.consultarRascunho(idRascunho)
      if (montado.current) definirComparacao(central)
    } catch (falha) {
      if (montado.current)
        definirErro(falha instanceof Error ? falha.message : 'Falha ao consultar rascunho central.')
    } finally {
      ocupado.current = false
      if (montado.current) definirEnviando(false)
    }
  }
  function resolverRascunho(usarCentral: boolean) {
    if (!comparacao || ocupado.current) return
    if (usarCentral) definirFormulario(structuredClone(comparacao.definition))
    definirVersaoRascunho(comparacao.version)
    envioRascunho.current = null
    definirRascunhoPendente(false)
    definirCongelado(false)
    definirConflitoRascunho(false)
    definirComparacao(null)
    definirErro('')
    definirAviso('Escolha aplicada à edição. Salve para registrar uma nova versão.')
  }
  function corrigirPublicacao() {
    if (!publicacaoRejeitada || ocupado.current || !formulario) return
    comando.current = null
    definirFormulario({
      ...formulario,
      versionId: crypto.randomUUID(),
      groups: formulario.groups.map((grupo) => ({
        ...grupo,
        id: crypto.randomUUID(),
        items: grupo.items.map((item) => ({ ...item, id: crypto.randomUUID() })),
      })),
    })
    definirIdRascunho(crypto.randomUUID())
    definirVersaoRascunho(0)
    definirCongelado(false)
    definirPublicacaoRejeitada(false)
    definirErro('')
    definirAviso('Definição preservada para correção em um novo comando.')
  }
  return {
    publicacaoRejeitada,
    corrigirPublicacao,
    comparacao,
    compararRascunho,
    resolverRascunho,
    conflitoRascunho,
    rascunhos,
    salvarRascunho,
    retomar,
    rascunhoPendente,
    modeloFixo,
    publicacaoIniciada: Boolean(comando.current),
    busca,
    definirBusca,
    categoria,
    definirCategoria,
    categorias,
    pagina,
    carregando,
    erroConsulta,
    erro,
    aviso,
    detalhe,
    formulario,
    congelado,
    enviando,
    abrir,
    editar,
    publicar,
    consultar,
    fechar: () => {
      if (!comando.current && !envioRascunho.current) definirFormulario(null)
    },
    aplicar: () => definirFiltro({ busca, categoria, offset: 0 }),
    offset: filtro.offset,
    paginar: (offset: number) => definirFiltro((atual) => ({ ...atual, offset })),
    recarregar: () => definirTentativa((valor) => valor + 1),
    adicionarGrupo: () => editar((atual) => ({ ...atual, groups: [...atual.groups, grupo()] })),
    adicionarPergunta: (indice: number) =>
      editar((atual) => ({
        ...atual,
        groups: atual.groups.map((item, i) =>
          i === indice ? { ...item, items: [...item.items, pergunta()] } : item,
        ),
      })),
  }
}
