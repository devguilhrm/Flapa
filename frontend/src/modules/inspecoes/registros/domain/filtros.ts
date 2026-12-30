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

export type FiltrosConsulta = {
  equipamento: string
  criticidade: 'TODAS' | CriticidadeNaoConformidade
  inicio: string
  fim: string
}

export const filtrosConsultaIniciais: FiltrosConsulta = {
  equipamento: 'TODOS',
  criticidade: 'TODAS',
  inicio: '',
  fim: '',
}

export function temFiltrosConsulta(filtros: FiltrosConsulta) {
  return (
    filtros.equipamento !== 'TODOS' ||
    filtros.criticidade !== 'TODAS' ||
    Boolean(filtros.inicio || filtros.fim)
  )
}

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
  filtrosInspecao?: FiltrosConsulta
  filtrosNaoConformidade?: FiltrosConsulta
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
    filtrosInspecao = filtrosConsultaIniciais,
    filtrosNaoConformidade = filtrosConsultaIniciais,
  }: ConsultaGestao,
  agora: Date,
) {
  const inspecoes: InspecaoApresentacao[] = [...demonstrativas, ...registrosDoServico].map(
    (inspecao) => ({
      ...inspecao,
      equipamento:
        inspecao.equipamento ?? equipamentos.find((item) => item.id === inspecao.equipamento_id),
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

  function atendePeriodo(data: Date | null, criterios: FiltrosConsulta) {
    const inicio = interpretarDataInput(criterios.inicio)
    const fim = interpretarDataInput(criterios.fim)
    if (!inicio && !fim) return true
    return Boolean(data && (!inicio || data >= inicio) && (!fim || data <= fim))
  }

  function atendeFiltrosOcorrencia(item: NaoConformidade, criterios: FiltrosConsulta) {
    if (criterios.equipamento !== 'TODOS' && item.equipamentoId !== criterios.equipamento)
      return false
    if (criterios.criticidade !== 'TODAS' && item.criticidade !== criterios.criticidade)
      return false
    const origem = inspecoes.find((inspecao) => inspecao.codigo === item.inspecaoCodigo)
    const data =
      interpretarDataTexto(item.historico[0]?.quando, agora) ??
      interpretarDataTexto(origem?.iniciadaEm, agora) ??
      interpretarDataTexto(item.prazo, agora)
    return atendePeriodo(data, criterios)
  }

  const buscaInspecao = termo.trim().toLocaleLowerCase('pt-BR')
  const inspecoesVisiveis = inspecoesDaFrente.filter((inspecao) => {
    if (
      filtrosInspecao.equipamento !== 'TODOS' &&
      inspecao.equipamento_id !== filtrosInspecao.equipamento
    )
      return false
    if (!atendePeriodo(interpretarDataTexto(inspecao.iniciadaEm, agora), filtrosInspecao))
      return false
    if (filtrosInspecao.criticidade !== 'TODAS') {
      const peso = { BAIXA: 1, MEDIA: 2, ALTA: 3, CRITICA: 4 }
      const maior = ocorrenciasDaFrente
        .filter((item) => item.inspecaoCodigo === inspecao.codigo)
        .reduce<
          CriticidadeNaoConformidade | undefined
        >((atual, item) => (!atual || peso[item.criticidade] > peso[atual] ? item.criticidade : atual), undefined)
      if (maior !== filtrosInspecao.criticidade) return false
    }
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
      if (!atendeFiltrosOcorrencia(item, filtrosNaoConformidade)) return false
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

    return ocorrenciasDaFrente
      .filter((item) => {
        if (situacaoOcorrencia !== 'TODAS' && item.situacao !== situacaoOcorrencia) return false
        if (
          !atendeFiltrosOcorrencia(item, {
            equipamento: equipamentoOcorrencia,
            criticidade: criticidadeOcorrencia,
            inicio: dataInicioOcorrencia,
            fim: dataFimOcorrencia,
          })
        )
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
    opcoesEquipamentosInspecoes: Array.from(
      new Map(
        inspecoesDaFrente.flatMap((item) =>
          item.equipamento
            ? [
                [
                  item.equipamento.id,
                  {
                    id: item.equipamento.id,
                    frota: item.equipamento.frota,
                    equipamento: `${item.equipamento.fabricante} ${item.equipamento.modelo}`,
                  },
                ] as const,
              ]
            : [],
        ),
      ).values(),
    ),
    inspecoesVisiveis,
    naoConformidadesVisiveis,
    opcoesEquipamentosOcorrencias,
    ultimasOcorrencias,
    contagens,
    contagensNC,
  }
}
