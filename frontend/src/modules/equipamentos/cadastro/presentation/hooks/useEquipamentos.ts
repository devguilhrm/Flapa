import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  cadastroEquipamentos,
  cadastroCentralEquipamentos,
} from '../../../../../app/composicao/equipamentos'
import { modoDemonstracao } from '../../../../../app/composicao/sessao'
import { ErroApi } from '../../../../../lib/erro-api'
import type { DeclaracaoOperacional, ReferenciasFrota } from '../../domain/cadastro-central'
import { consultarEquipamentos as consultarFrota } from '../../application/consultar'
import type { Equipamento } from '../../domain/dados'
import { filtrosVazios, type FiltrosEquipamentos } from '../../domain/filtros'

type RascunhoEquipamento = Omit<Equipamento, 'id'>

const rascunhoVazio: RascunhoEquipamento = {
  frota: '',
  patrimonio: '',
  placa: '',
  numeroSerie: '',
  fabricante: '',
  modelo: '',
  categoria: '',
  frenteAtual: '',
  ativo: true,
}

function consultarEquipamentos() {
  try {
    return { equipamentos: cadastroEquipamentos.listar(), erro: '' }
  } catch {
    return {
      equipamentos: [],
      erro: 'Não foi possível ler os cadastros deste dispositivo. Tente carregar novamente.',
    }
  }
}

export function useEquipamentos() {
  const demonstracao = modoDemonstracao()
  const [consulta, definirConsulta] = useState(() =>
    demonstracao ? consultarEquipamentos() : { equipamentos: [] as Equipamento[], erro: '' },
  )
  const [referencias, definirReferencias] = useState<ReferenciasFrota>({
    fabricantes: [],
    categorias: [],
    modelos: [],
    frentes: [],
  })
  const [carregando, definirCarregando] = useState(!demonstracao)
  const [salvando, definirSalvando] = useState(false)
  const [tentativa, definirTentativa] = useState(0)
  const montado = useRef(true)
  const idCriacao = useRef('')
  useEffect(() => {
    montado.current = true
    if (demonstracao)
      return () => {
        montado.current = false
      }
    const controller = new AbortController()
    definirCarregando(true)
    cadastroCentralEquipamentos
      .consultar(controller.signal)
      .then((resultado) => {
        if (!controller.signal.aborted) {
          definirConsulta({ equipamentos: resultado.equipamentos, erro: '' })
          definirReferencias(resultado.referencias)
        }
      })
      .catch((erro: unknown) => {
        if (!controller.signal.aborted)
          definirConsulta({
            equipamentos: [],
            erro: erro instanceof Error ? erro.message : 'Não foi possível consultar a API.',
          })
      })
      .finally(() => {
        if (!controller.signal.aborted) definirCarregando(false)
      })
    return () => {
      montado.current = false
      controller.abort()
    }
  }, [demonstracao, tentativa])
  const equipamentos = consulta.equipamentos
  const [busca, definirBusca] = useState('')
  const [filtros, definirFiltros] = useState<FiltrosEquipamentos>({ ...filtrosVazios })
  const [filtrosAberto, definirFiltrosAberto] = useState(false)
  const [idSelecionado, definirIdSelecionado] = useState<string>()
  const [idEmEdicao, definirIdEmEdicao] = useState<string | null>()
  const [rascunho, definirRascunho] = useState<RascunhoEquipamento>(rascunhoVazio)
  const [erroFormulario, definirErroFormulario] = useState('')
  const [conflitoEdicao, definirConflitoEdicao] = useState<Equipamento | null>(null)
  const [aviso, definirAviso] = useState('')
  const [erroAlteracao, definirErroAlteracao] = useState('')

  const [recorteCentral, definirRecorteCentral] = useState<Equipamento[]>([])
  const [consultandoFiltros, definirConsultandoFiltros] = useState(false)
  const [erroFiltros, definirErroFiltros] = useState('')
  const [tentativaFiltros, definirTentativaFiltros] = useState(0)
  const temRecorte = Boolean(
    busca.trim() ||
      Object.entries(filtros).some(
        ([campo, valor]) => !['inicio', 'fim'].includes(campo) && valor && valor !== 'todos',
      ),
  )
  useEffect(() => {
    if (demonstracao || !temRecorte || carregando) {
      definirErroFiltros('')
      definirConsultandoFiltros(false)
      return
    }
    const controller = new AbortController()
    definirConsultandoFiltros(true)
    definirErroFiltros('')
    definirRecorteCentral([])
    const temporizador = setTimeout(() => {
      void cadastroCentralEquipamentos
        .pesquisar(busca, filtros, referencias, controller.signal)
        .then((itens) => {
          if (!controller.signal.aborted) definirRecorteCentral(itens)
        })
        .catch((erro: unknown) => {
          if (!controller.signal.aborted)
            definirErroFiltros(
              erro instanceof Error ? erro.message : 'Não foi possível consultar os filtros.',
            )
        })
        .finally(() => {
          if (!controller.signal.aborted) definirConsultandoFiltros(false)
        })
    }, 200)
    return () => {
      clearTimeout(temporizador)
      controller.abort()
    }
  }, [
    demonstracao,
    temRecorte,
    carregando,
    busca,
    filtros,
    referencias,
    equipamentos,
    tentativaFiltros,
  ])
  const visiveis = demonstracao
    ? consultarFrota(equipamentos, busca, filtros)
    : temRecorte
      ? recorteCentral
      : equipamentos
  const selecionado = visiveis.find((item) => item.id === idSelecionado)
  const resumo = demonstracao ? equipamentos : visiveis
  const totalAtivos = resumo.filter((item) => item.ativo).length

  function abrirFormulario(id: string | null) {
    if (!id) idCriacao.current = crypto.randomUUID()
    const equipamento = id ? equipamentos.find((item) => item.id === id) : undefined
    definirConflitoEdicao(null)
    definirIdEmEdicao(id)
    definirRascunho(equipamento ? { ...equipamento } : { ...rascunhoVazio })
    definirErroFormulario('')
  }

  function atualizarRascunho(campo: keyof RascunhoEquipamento, valor: string | boolean) {
    definirRascunho((atual) => ({
      ...atual,
      [campo]: valor,
      ...(!demonstracao && (campo === 'categoria' || campo === 'fabricante')
        ? { modelo: '', modelo_id: null }
        : {}),
    }))
    definirErroFormulario('')
  }

  function salvarFormulario(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!demonstracao) return salvarCentral()
    try {
      const equipamento = cadastroEquipamentos.salvarRascunho(rascunho, idEmEdicao ?? null)
      definirConsulta({ equipamentos: cadastroEquipamentos.listar(), erro: '' })
      definirBusca('')
      definirFiltros({ ...filtrosVazios })
      definirIdSelecionado(equipamento.id)
      definirAviso(idEmEdicao ? 'Cadastro atualizado.' : 'Equipamento cadastrado.')
      return true
    } catch (erro) {
      definirErroFormulario(
        erro instanceof Error ? erro.message : 'Não foi possível salvar o equipamento.',
      )
      return false
    }
  }

  async function salvarCentral() {
    if (salvando || conflitoEdicao) return false
    const anterior = equipamentos.find((item) => item.id === idEmEdicao)
    const modelo = referencias.modelos.find((item) => item.id === rascunho.modelo_id)
    const frenteId = rascunho.frente_atual_id
    if (!modelo || !frenteId || !rascunho.frota.trim()) {
      definirErroFormulario('Selecione modelo e frente válidos e informe a frota.')
      return false
    }
    if (anterior && (anterior.frente_atual_id !== frenteId || anterior.ativo !== rascunho.ativo)) {
      definirErroFormulario('Use as ações de transferência ou situação no detalhe do equipamento.')
      return false
    }
    definirSalvando(true)
    try {
      const id = anterior?.id ?? idCriacao.current
      await cadastroCentralEquipamentos.salvar({
        id,
        modeloId: modelo.id,
        frenteId,
        frota: rascunho.frota.trim(),
        versao: idEmEdicao ? rascunho.versao : undefined,
        anoFabricacao: rascunho.anoFabricacao,
        codigoInterno: rascunho.codigoInterno,
        patrimonio: rascunho.patrimonio,
        placa: rascunho.placa,
        numeroSerie: rascunho.numeroSerie,
        qrToken: rascunho.qr_token,
      })
      const resultado = await cadastroCentralEquipamentos.consultar()
      if (!montado.current) return false
      definirConsulta({ equipamentos: resultado.equipamentos, erro: '' })
      definirReferencias(resultado.referencias)
      definirIdSelecionado(id)
      definirAviso('Cadastro confirmado no servidor.')
      return true
    } catch (erro) {
      if (montado.current) {
        definirErroFormulario(
          erro instanceof Error ? erro.message : 'Não foi possível salvar no servidor.',
        )
        if (idEmEdicao && erro instanceof ErroApi && erro.code === 'VERSION_CONFLICT') {
          try {
            const resultado = await cadastroCentralEquipamentos.consultar()
            if (montado.current) {
              definirConsulta({ equipamentos: resultado.equipamentos, erro: '' })
              definirReferencias(resultado.referencias)
              definirConflitoEdicao(
                resultado.equipamentos.find((item) => item.id === idEmEdicao) ?? null,
              )
            }
          } catch {
            if (montado.current)
              definirErroFormulario(
                'Conflito de versão. Sua edição foi preservada; recarregue a consulta antes de reconciliar.',
              )
          }
        }
      }
      return false
    } finally {
      if (montado.current) definirSalvando(false)
    }
  }

  async function alterarCadastro(
    operacao: 'situacao' | 'transferencia',
    motivo: string,
    frenteId?: string,
  ) {
    const equipamento = selecionado
    if (!equipamento?.versao) return false
    const versao = equipamento.versao
    return confirmarAlteracao(async () => {
      if (operacao === 'transferencia') {
        if (!frenteId) throw new Error('Selecione a frente de destino.')
        if (!motivo.trim()) throw new Error('Informe o motivo da transferência.')
        await cadastroCentralEquipamentos.transferir(
          equipamento.id,
          versao,
          frenteId,
          motivo.trim(),
        )
      } else {
        if (!motivo.trim()) throw new Error('Informe o motivo da mudança de situação.')
        await cadastroCentralEquipamentos.alterarSituacao(
          equipamento.id,
          versao,
          !equipamento.ativo,
          motivo.trim(),
        )
      }
    })
  }

  async function confirmarAlteracao(gravar: () => Promise<void>) {
    if (salvando) return false
    definirSalvando(true)
    definirErroAlteracao('')
    try {
      await gravar()
      const resultado = await cadastroCentralEquipamentos.consultar()
      if (!montado.current) return false
      definirConsulta({ equipamentos: resultado.equipamentos, erro: '' })
      definirAviso('Alteração confirmada no servidor.')
      return true
    } catch (erro) {
      if (montado.current)
        definirErroAlteracao(
          erro instanceof Error ? erro.message : 'Não foi possível concluir a alteração.',
        )
      return false
    } finally {
      if (montado.current) definirSalvando(false)
    }
  }

  return {
    totalCadastrados: resumo.length,
    consultandoFiltros,
    erroFiltros,
    repetirFiltros: () => definirTentativaFiltros((valor) => valor + 1),
    atualizarCatalogos: async () => {
      try {
        const resultado = await cadastroCentralEquipamentos.consultar()
        if (montado.current) {
          definirConsulta({ equipamentos: resultado.equipamentos, erro: '' })
          definirReferencias(resultado.referencias)
        }
      } catch (erro) {
        if (montado.current)
          definirErroAlteracao(
            erro instanceof Error ? erro.message : 'Não foi possível atualizar os catálogos.',
          )
      }
    },
    demonstracao,
    referencias,
    carregando,
    salvando,
    erroAlteracao,
    alterarCadastro,
    declararEstado: (comando: DeclaracaoOperacional) => {
      const id = selecionado?.id
      return id
        ? confirmarAlteracao(() => cadastroCentralEquipamentos.declararEstado(id, comando))
        : Promise.resolve(false)
    },
    equipamentos,
    busca,
    definirBusca,
    filtros,
    visiveis,
    selecionado,
    idSelecionado,
    definirIdSelecionado,
    totalAtivos,
    formularioAberto: idEmEdicao !== undefined,
    equipamentoEmEdicao: idEmEdicao
      ? equipamentos.find((item) => item.id === idEmEdicao)
      : undefined,
    rascunho,
    erroFormulario,
    conflitoEdicao,
    reaplicarEdicao: () => {
      if (!conflitoEdicao) return
      definirRascunho((atual) => ({
        ...atual,
        versao: conflitoEdicao.versao,
        frente_atual_id: conflitoEdicao.frente_atual_id,
        frenteAtual: conflitoEdicao.frenteAtual,
        ativo: conflitoEdicao.ativo,
      }))
      definirConflitoEdicao(null)
      definirErroFormulario('')
    },
    usarCadastroCentral: () => {
      if (!conflitoEdicao) return
      definirRascunho({ ...conflitoEdicao })
      definirConflitoEdicao(null)
      definirErroFormulario('')
    },
    aviso,
    abrirFormulario,
    atualizarRascunho,
    salvarFormulario,
    fecharFormulario: () => definirIdEmEdicao(undefined),
    fecharAviso: () => definirAviso(''),
    erroConsulta: consulta.erro,
    recarregar: () =>
      demonstracao
        ? definirConsulta(consultarEquipamentos())
        : definirTentativa((valor) => valor + 1),
    filtrosAberto,
    abrirFiltros: () => definirFiltrosAberto(true),
    fecharFiltros: () => definirFiltrosAberto(false),
    aplicarFiltros: (criterios: FiltrosEquipamentos, fechar = true) => {
      definirFiltros({ ...criterios })
      definirIdSelecionado(undefined)
      if (fechar) definirFiltrosAberto(false)
    },
    limparFiltros: () => {
      definirBusca('')
      definirFiltros({ ...filtrosVazios })
      definirIdSelecionado(undefined)
    },
  }
}
