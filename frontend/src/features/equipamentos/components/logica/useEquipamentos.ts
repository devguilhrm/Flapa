// ==========================================
// IMPORTAÇÕES
// ==========================================

import { useMemo, useState, type FormEvent } from 'react'
import type { Equipamento } from '../../../../modules/equipamentos/cadastro/domain/dados'
import { cadastroEquipamentos as servicoEquipamentos } from '../../../../app/composicao'
import { validarEquipamento } from '../../../../modules/equipamentos/cadastro/domain/regras'

// ==========================================
// TIPOS
// ==========================================

type Situacao = 'todos' | 'ativos' | 'inativos'
type RascunhoEquipamento = Omit<Equipamento, 'id'>

// ==========================================
// CONFIGURAÇÕES E CONSTANTES
// ==========================================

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

// ==========================================
// HOOK DE EQUIPAMENTOS
// ==========================================

export function useEquipamentos() {
  // ==========================================
  // ESTADOS
  // ==========================================

  const [equipamentos, definirEquipamentos] = useState(() => servicoEquipamentos.listar())
  const [busca, definirBusca] = useState('')
  const [situacao, definirSituacao] = useState<Situacao>('todos')
  const [idSelecionado, definirIdSelecionado] = useState<string>()
  const [idEmEdicao, definirIdEmEdicao] = useState<string | null>()
  const [rascunho, definirRascunho] = useState<RascunhoEquipamento>(rascunhoVazio)
  const [erroFormulario, definirErroFormulario] = useState('')
  const [aviso, definirAviso] = useState('')

  // ==========================================
  // FILTROS E DADOS CALCULADOS
  // ==========================================

  const visiveis = useMemo(
    () =>
      servicoEquipamentos
        .buscar(busca)
        .filter(
          (equipamento) => situacao === 'todos' || equipamento.ativo === (situacao === 'ativos'),
        ),
    [equipamentos, busca, situacao],
  )

  const selecionado = equipamentos.find((item) => item.id === idSelecionado)
  const totalAtivos = equipamentos.filter((item) => item.ativo).length

  // ==========================================
  // ABRIR FORMULÁRIO
  // ==========================================

  function abrirFormulario(id: string | null) {
    const equipamento = id ? equipamentos.find((item) => item.id === id) : undefined

    definirIdEmEdicao(id)
    definirRascunho(equipamento ? { ...equipamento } : { ...rascunhoVazio })
    definirErroFormulario('')
  }

  // ==========================================
  // ATUALIZAR RASCUNHO
  // ==========================================

  function atualizarRascunho(campo: keyof RascunhoEquipamento, valor: string | boolean) {
    definirRascunho((atual) => ({ ...atual, [campo]: valor }))
    definirErroFormulario('')
  }

  // ==========================================
  // SALVAR FORMULÁRIO
  // ==========================================

  function salvarFormulario(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()

    // ==========================================
    // VALIDAÇÃO DOS CAMPOS OBRIGATÓRIOS
    // ==========================================

    const obrigatorios = [rascunho.frota, rascunho.fabricante, rascunho.modelo, rascunho.categoria]

    if (obrigatorios.some((valor) => !valor.trim())) {
      definirErroFormulario('Preencha frota, fabricante, modelo e categoria.')
      return
    }

    // ==========================================
    // MONTAGEM DO EQUIPAMENTO
    // ==========================================

    const equipamento: Equipamento = {
      ...rascunho,
      id: idEmEdicao ?? crypto.randomUUID(),
      frota: rascunho.frota.trim(),
      fabricante: rascunho.fabricante.trim(),
      modelo: rascunho.modelo.trim(),
      categoria: rascunho.categoria.trim(),
    }

    // ==========================================
    // VALIDAÇÃO DO EQUIPAMENTO
    // ==========================================

    const erro = validarEquipamento(equipamento, equipamentos)

    if (erro) {
      definirErroFormulario(erro)
      return
    }

    // ==========================================
    // CADASTRO OU ATUALIZAÇÃO
    // ==========================================

    const editando = Boolean(idEmEdicao)

    if (editando) servicoEquipamentos.atualizar(idEmEdicao!, equipamento)
    else servicoEquipamentos.cadastrar(equipamento)

    // ==========================================
    // ATUALIZAÇÃO DOS ESTADOS E AVISO
    // ==========================================

    definirEquipamentos(servicoEquipamentos.listar())
    definirIdSelecionado(equipamento.id)
    definirIdEmEdicao(undefined)
    definirAviso(editando ? 'Cadastro atualizado.' : 'Equipamento cadastrado.')
  }

  // ==========================================
  // RETORNO DO HOOK
  // ==========================================

  return {
    equipamentos,
    busca,
    definirBusca,
    situacao,
    definirSituacao,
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
  }
}
