import { useState, type FormEvent } from 'react'
import { cadastroEquipamentos } from '../../../../../app/composicao/equipamentos'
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
  const [consulta, definirConsulta] = useState(consultarEquipamentos)
  const equipamentos = consulta.equipamentos
  const [busca, definirBusca] = useState('')
  const [filtros, definirFiltros] = useState<FiltrosEquipamentos>({ ...filtrosVazios })
  const [filtrosAberto, definirFiltrosAberto] = useState(false)
  const [idSelecionado, definirIdSelecionado] = useState<string>()
  const [idEmEdicao, definirIdEmEdicao] = useState<string | null>()
  const [rascunho, definirRascunho] = useState<RascunhoEquipamento>(rascunhoVazio)
  const [erroFormulario, definirErroFormulario] = useState('')
  const [aviso, definirAviso] = useState('')

  const visiveis = consultarFrota(equipamentos, busca, filtros)
  const selecionado = visiveis.find((item) => item.id === idSelecionado)
  const totalAtivos = equipamentos.filter((item) => item.ativo).length

  function abrirFormulario(id: string | null) {
    const equipamento = id ? equipamentos.find((item) => item.id === id) : undefined
    definirIdEmEdicao(id)
    definirRascunho(equipamento ? { ...equipamento } : { ...rascunhoVazio })
    definirErroFormulario('')
  }

  function atualizarRascunho(campo: keyof RascunhoEquipamento, valor: string | boolean) {
    definirRascunho((atual) => ({ ...atual, [campo]: valor }))
    definirErroFormulario('')
  }

  function salvarFormulario(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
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

  return {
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
    aviso,
    abrirFormulario,
    atualizarRascunho,
    salvarFormulario,
    fecharFormulario: () => definirIdEmEdicao(undefined),
    fecharAviso: () => definirAviso(''),
    erroConsulta: consulta.erro,
    recarregar: () => definirConsulta(consultarEquipamentos()),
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
