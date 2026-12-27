import type { Equipamento } from '../../../equipamentos/api/domain'
import type {
  CriticidadeNaoConformidade,
  NaoConformidade,
  SituacaoNaoConformidade,
} from '../../ocorrencias/domain/dados'
import {
  interpretarDataInput,
  interpretarDataTexto,
  type FiltroInspecao,
  type InspecaoApresentacao,
} from './consulta'
import type { InspecaoLista } from './dados'

export type ConsultaGestao = {
  equipamentos: Equipamento[]
  demonstrativas: InspecaoLista[]
  registrosDoServico: InspecaoLista[]
  naoConformidades: NaoConformidade[]
  frente: string | null
  termo: string
  filtro: FiltroInspecao
  termoNaoConformidade: string
  filtroNaoConformidade: 'TODAS' | SituacaoNaoConformidade
  termoOcorrencia: string
  situacaoOcorrencia: 'TODAS' | SituacaoNaoConformidade
  equipamentoOcorrencia: string
  criticidadeOcorrencia: 'TODAS' | CriticidadeNaoConformidade
  dataInicioOcorrencia: string
  dataFimOcorrencia: string
}
export function consultarGestaoInspecoes(
  {
    equipamentos,
    demonstrativas,
    registrosDoServico,
    naoConformidades,
    frente,
    termo,
    filtro,
    termoNaoConformidade,
    filtroNaoConformidade,
    termoOcorrencia,
    situacaoOcorrencia,
    equipamentoOcorrencia,
    criticidadeOcorrencia,
    dataInicioOcorrencia,
    dataFimOcorrencia,
  }: ConsultaGestao,
  agora: Date,
) {
  const inspecoes: InspecaoApresentacao[] = [...demonstrativas, ...registrosDoServico].map(
    (inspecao) => ({
      ...inspecao,
      equipamento: equipamentos.find((item) => item.id === inspecao.equipamento_id),
    }),
  )
  const inspecoesDaFrente = inspecoes.filter(
    (item) =>
      item.situacao !== 'RASCUNHO' &&
      (!frente || (item.equipamento?.frenteAtual ?? 'Sem frente') === frente),
  )
  const ocorrenciasDaFrente = naoConformidades.filter(
    (item) =>
      !frente ||
      (equipamentos.find((equipamento) => equipamento.id === item.equipamentoId)?.frenteAtual ??
        'Sem frente') === frente,
  )

  const buscaInspecao = termo.trim().toLocaleLowerCase('pt-BR')
  const inspecoesVisiveis = inspecoesDaFrente.filter((inspecao) => {
    const atendeSituacao = filtro === 'TODAS' || inspecao.situacao === filtro
    const campos = [
      inspecao.codigo,
      inspecao.titulo,
      inspecao.responsavel,
      inspecao.equipamento?.frota,
      inspecao.equipamento?.modelo,
    ]
    return (
      atendeSituacao &&
      (!buscaInspecao ||
        campos.some((campo) => campo?.toLocaleLowerCase('pt-BR').includes(buscaInspecao)))
    )
  })

  const buscaNC = termoNaoConformidade.trim().toLocaleLowerCase('pt-BR')
  const identificarCategoria = (item: NaoConformidade) => ({
    ...item,
    categoria: equipamentos.find((equipamento) => equipamento.id === item.equipamentoId)?.categoria,
  })
  const naoConformidadesVisiveis = ocorrenciasDaFrente
    .filter((item) => {
      const atendeSituacao =
        filtroNaoConformidade === 'TODAS' || item.situacao === filtroNaoConformidade
      const campos = [
        item.codigo,
        item.inspecaoCodigo,
        item.frota,
        item.equipamento,
        item.item,
        item.componente,
        item.tipoDefeito,
        item.responsavel,
      ]
      return (
        atendeSituacao &&
        (!buscaNC || campos.some((campo) => campo.toLocaleLowerCase('pt-BR').includes(buscaNC)))
      )
    })
    .map(identificarCategoria)

  const opcoesEquipamentosOcorrencias = (() => {
    const mapa = new Map<string, { id: string; frota: string; equipamento: string }>()
    for (const item of ocorrenciasDaFrente) {
      if (!mapa.has(item.equipamentoId)) {
        mapa.set(item.equipamentoId, {
          id: item.equipamentoId,
          frota: item.frota,
          equipamento: item.equipamento,
        })
      }
    }
    return Array.from(mapa.values())
  })()

  const ultimasOcorrencias = (() => {
    const busca = termoOcorrencia.trim().toLocaleLowerCase('pt-BR')
    const inicio = interpretarDataInput(dataInicioOcorrencia)
    const fim = interpretarDataInput(dataFimOcorrencia)

    return ocorrenciasDaFrente
      .filter((item) => {
        if (situacaoOcorrencia !== 'TODAS' && item.situacao !== situacaoOcorrencia) return false
        if (equipamentoOcorrencia !== 'TODOS' && item.equipamentoId !== equipamentoOcorrencia)
          return false
        if (criticidadeOcorrencia !== 'TODAS' && item.criticidade !== criticidadeOcorrencia)
          return false

        if (busca) {
          const campos = [
            item.codigo,
            item.inspecaoCodigo,
            item.frota,
            item.equipamento,
            item.item,
            item.componente,
            item.tipoDefeito,
            item.responsavel,
            item.inspetorRelator ?? '',
          ]
          if (!campos.some((campo) => campo.toLocaleLowerCase('pt-BR').includes(busca)))
            return false
        }

        if (inicio || fim) {
          const inspecaoOrigem = inspecoes.find(
            (inspecao) => inspecao.codigo === item.inspecaoCodigo,
          )
          const dataItem =
            interpretarDataTexto(item.historico[0]?.quando, agora) ??
            interpretarDataTexto(inspecaoOrigem?.iniciadaEm, agora) ??
            interpretarDataTexto(item.prazo, agora)
          if (!dataItem) return false
          if (inicio && dataItem < inicio) return false
          if (fim && dataItem > fim) return false
        }

        return true
      })
      .map(identificarCategoria)
  })()
  const contagens = {
    emAberto: inspecoesDaFrente.filter((item) => item.situacao === 'EM_ABERTO').length,
    total: inspecoesDaFrente.length,
    emAndamento: inspecoesDaFrente.filter((item) => item.situacao === 'EM_ANDAMENTO').length,
    aguardando: inspecoesDaFrente.filter((item) => item.situacao === 'AGUARDANDO_VALIDACAO').length,
    concluidas: inspecoesDaFrente.filter((item) => item.situacao === 'CONCLUIDA').length,
    canceladas: inspecoesDaFrente.filter((item) => item.situacao === 'CANCELADA').length,
  }

  const contagensNC = {
    total: ocorrenciasDaFrente.length,
    abertas: ocorrenciasDaFrente.filter(
      (item) => !['RESOLVIDA', 'CANCELADA'].includes(item.situacao),
    ).length,
    criticas: ocorrenciasDaFrente.filter(
      (item) =>
        item.criticidade === 'CRITICA' && !['RESOLVIDA', 'CANCELADA'].includes(item.situacao),
    ).length,
  }

  return {
    inspecoesVisiveis,
    naoConformidadesVisiveis,
    opcoesEquipamentosOcorrencias,
    ultimasOcorrencias,
    contagens,
    contagensNC,
  }
}
