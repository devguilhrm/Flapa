import { useSearchParams } from 'react-router-dom'
import {
  ocorrenciasService,
  type NaoConformidade,
  type AtualizacaoTratamento,
  type SituacaoNaoConformidade,
  type CriticidadeNaoConformidade,
} from '../../../../services/inspecoes/ocorrencias'
export type {
  SituacaoNaoConformidade,
  CriticidadeNaoConformidade,
} from '../../../../services/inspecoes/ocorrencias'
import { useEffect, useMemo, useState } from 'react'
import { inspecoesDemonstrativas } from '../../../../data/inspecoes'
import { servicoEquipamentos } from '../../../../services/equipamentos/cadastro'
import { inspecoesService } from '../../../../services/inspecoes/inspecoes'
import type { InspecaoLista, SituacaoInspecao } from '../../../../models/inspecoesModel'

export type FiltroInspecao = 'TODAS' | Exclude<SituacaoInspecao, 'RASCUNHO'>
export type AbaInspecoes = 'inspecoes' | 'nao-conformidades' | 'ultimas-ocorrencias'
type InspecaoApresentacao = InspecaoLista & {
  equipamento?: ReturnType<typeof servicoEquipamentos.listar>[number]
}

export const rotulosSituacao: Record<SituacaoInspecao, string> = {
  RASCUNHO: 'Rascunho',
  EM_ANDAMENTO: 'Em andamento',
  AGUARDANDO_VALIDACAO: 'Aguardando validação',
  CONCLUIDA: 'Concluída',
  CANCELADA: 'Cancelada',
}

export const rotulosNaoConformidade: Record<SituacaoNaoConformidade, string> = {
  NOVA: 'Nova',
  ATRIBUIDA: 'Atribuída',
  EM_TRATAMENTO: 'Em tratamento',
  AGUARDANDO_VERIFICACAO: 'Aguardando verificação',
  RESOLVIDA: 'Resolvida',
}

export const rotulosCriticidade: Record<CriticidadeNaoConformidade, string> = {
  BAIXA: 'Baixa',
  MEDIA: 'Média',
  ALTA: 'Alta',
  CRITICA: 'Crítica',
}

function lerAbaParametro(valor: string | null): AbaInspecoes {
  if (valor === 'nao-conformidades' || valor === 'ultimas-ocorrencias') return valor
  return 'inspecoes'
}

function lerFiltroInspecao(valor: string | null): FiltroInspecao {
  switch (valor) {
    case 'EM_ANDAMENTO':
    case 'AGUARDANDO_VALIDACAO':
    case 'CONCLUIDA':
    case 'CANCELADA':
      return valor
    default:
      return 'TODAS'
  }
}

function formatarDataInspecao(data: string): string {
  const dataConvertida = new Date(data)
  return Number.isNaN(dataConvertida.getTime()) ? data : dataConvertida.toLocaleString('pt-BR')
}

function interpretarDataTexto(texto?: string): Date | null {
  if (!texto) return null
  const limpo = texto.trim().toLocaleLowerCase('pt-BR')
  const agora = new Date()
  if (limpo.startsWith('hoje')) {
    return new Date(agora.getFullYear(), agora.getMonth(), agora.getDate())
  }
  if (limpo.startsWith('ontem')) {
    return new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - 1)
  }
  const br = limpo.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/)
  if (br) {
    return new Date(Number(br[3]), Number(br[2]) - 1, Number(br[1]))
  }
  const iso = limpo.match(/(\d{4})-(\d{2})-(\d{2})/)
  if (iso) {
    return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]))
  }
  return null
}

function interpretarDataInput(valor: string): Date | null {
  const partes = valor.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!partes) return null
  return new Date(Number(partes[1]), Number(partes[2]) - 1, Number(partes[3]))
}

function adaptarInspecaoDoServico(
  inspecao: ReturnType<typeof inspecoesService.listar>[number],
): InspecaoLista {
  const situacao: SituacaoInspecao =
    inspecao.status === 'CANCELADA'
      ? 'CANCELADA'
      : inspecao.status === 'EM_ANDAMENTO'
        ? 'EM_ANDAMENTO'
        : inspecao.resultado === 'PENDENTE'
          ? 'AGUARDANDO_VALIDACAO'
          : 'CONCLUIDA'

  const revisao = inspecao.revisao_atual

  return {
    id: inspecao.id,
    codigo: inspecao.codigo,
    equipamento_id: inspecao.equipamento_id,
    titulo: inspecao.modeloChecklist,
    responsavel: inspecao.inspetor,
    iniciadaEm: revisao ? formatarDataInspecao(revisao.iniciada_em_dispositivo) : 'Não disponível',
    situacao,
    progresso: situacao === 'EM_ANDAMENTO' ? 0 : 100,
  }
}

export function useInspecoes() {
  const [parametros] = useSearchParams()
  const equipamentos = useMemo(() => servicoEquipamentos.listar(), [])
  const registrosDoServico = useMemo(
    () => inspecoesService.listar().map(adaptarInspecaoDoServico),
    [],
  )
  const [abaAtiva, definirAbaAtiva] = useState<AbaInspecoes>(() =>
    lerAbaParametro(parametros.get('aba')),
  )
  const [termo, definirTermo] = useState(parametros.get('busca') ?? '')
  const [filtro, definirFiltro] = useState<FiltroInspecao>(() =>
    lerFiltroInspecao(parametros.get('situacao')),
  )
  const [termoNaoConformidade, definirTermoNaoConformidade] = useState('')
  const [filtroNaoConformidade, definirFiltroNaoConformidade] = useState<
    'TODAS' | SituacaoNaoConformidade
  >('TODAS')

  const [termoOcorrencia, definirTermoOcorrencia] = useState('')
  const [situacaoOcorrencia, definirSituacaoOcorrencia] = useState<
    'TODAS' | SituacaoNaoConformidade
  >('TODAS')
  const [equipamentoOcorrencia, definirEquipamentoOcorrencia] = useState('TODOS')
  const [criticidadeOcorrencia, definirCriticidadeOcorrencia] = useState<
    'TODAS' | CriticidadeNaoConformidade
  >('TODAS')
  const [dataInicioOcorrencia, definirDataInicioOcorrencia] = useState('')
  const [dataFimOcorrencia, definirDataFimOcorrencia] = useState('')

  const [naoConformidades, definirNaoConformidades] = useState(() => ocorrenciasService.listar())
  const [aviso, definirAviso] = useState('')
  const [erroTratamento, definirErroTratamento] = useState('')
  const [idExpandido, definirIdExpandido] = useState<string | undefined>(
    parametros.get('ocorrencia') ?? undefined,
  )

  useEffect(() => {
    definirAbaAtiva(lerAbaParametro(parametros.get('aba')))
    definirTermo(parametros.get('busca') ?? '')
    definirFiltro(lerFiltroInspecao(parametros.get('situacao')))
    definirIdExpandido(parametros.get('ocorrencia') ?? undefined)
  }, [parametros])

  const inspecoes: InspecaoApresentacao[] = useMemo(
    () =>
      [...inspecoesDemonstrativas, ...registrosDoServico].map((inspecao) => ({
        ...inspecao,
        equipamento: equipamentos.find((item) => item.id === inspecao.equipamento_id),
      })),
    [equipamentos, registrosDoServico],
  )

  const frente = parametros.get('frente')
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

  const opcoesEquipamentosOcorrencias = useMemo(() => {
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
  }, [ocorrenciasDaFrente])

  const ultimasOcorrencias = useMemo(() => {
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
            interpretarDataTexto(item.historico[0]?.quando) ??
            interpretarDataTexto(inspecaoOrigem?.iniciadaEm) ??
            interpretarDataTexto(item.prazo)
          if (!dataItem) return false
          if (inicio && dataItem < inicio) return false
          if (fim && dataItem > fim) return false
        }

        return true
      })
      .map(identificarCategoria)
  }, [
    ocorrenciasDaFrente,
    termoOcorrencia,
    situacaoOcorrencia,
    equipamentoOcorrencia,
    criticidadeOcorrencia,
    dataInicioOcorrencia,
    dataFimOcorrencia,
    inspecoes,
    equipamentos,
  ])

  const temFiltrosOcorrenciasAtivos = Boolean(
    termoOcorrencia.trim() ||
      situacaoOcorrencia !== 'TODAS' ||
      equipamentoOcorrencia !== 'TODOS' ||
      criticidadeOcorrencia !== 'TODAS' ||
      dataInicioOcorrencia ||
      dataFimOcorrencia,
  )

  function limparFiltrosOcorrencias() {
    definirTermoOcorrencia('')
    definirSituacaoOcorrencia('TODAS')
    definirEquipamentoOcorrencia('TODOS')
    definirCriticidadeOcorrencia('TODAS')
    definirDataInicioOcorrencia('')
    definirDataFimOcorrencia('')
  }

  const contagens = {
    total: inspecoesDaFrente.length,
    emAndamento: inspecoesDaFrente.filter((item) => item.situacao === 'EM_ANDAMENTO').length,
    aguardando: inspecoesDaFrente.filter((item) => item.situacao === 'AGUARDANDO_VALIDACAO').length,
    concluidas: inspecoesDaFrente.filter((item) => item.situacao === 'CONCLUIDA').length,
    canceladas: inspecoesDaFrente.filter((item) => item.situacao === 'CANCELADA').length,
  }

  const contagensNC = {
    total: ocorrenciasDaFrente.length,
    abertas: ocorrenciasDaFrente.filter((item) => item.situacao !== 'RESOLVIDA').length,
    criticas: ocorrenciasDaFrente.filter(
      (item) => item.criticidade === 'CRITICA' && item.situacao !== 'RESOLVIDA',
    ).length,
  }

  function salvarNaoConformidades(alterar: (itens: NaoConformidade[]) => NaoConformidade[]) {
    const itens = alterar(naoConformidades)
    try {
      ocorrenciasService.salvar(itens)
      definirNaoConformidades(itens)
      return true
    } catch {
      definirErroTratamento('Não foi possível salvar as alterações neste dispositivo.')
      return false
    }
  }

  function atualizarTratamento(id: string, atualizacao: AtualizacaoTratamento) {
    const atual = naoConformidades.find((item) => item.id === id)
    if (!atual) return
    if (
      atual.verificacaoExigida &&
      atualizacao.situacao === 'RESOLVIDA' &&
      !atualizacao.correcaoVerificada
    ) {
      definirErroTratamento(
        'Registre a verificação da correção antes de concluir esta não conformidade.',
      )
      return
    }

    const eventos: string[] = []
    if (atual.responsavel !== atualizacao.responsavel)
      eventos.push(`Responsável alterado para ${atualizacao.responsavel || 'não atribuído'}.`)
    if (atual.prazo !== atualizacao.prazo)
      eventos.push(`Prazo atualizado para ${atualizacao.prazo || 'não definido'}.`)
    if (atual.situacao !== atualizacao.situacao)
      eventos.push(`Situação alterada para ${rotulosNaoConformidade[atualizacao.situacao]}.`)
    if (atual.acaoCorretiva !== atualizacao.acaoCorretiva.trim())
      eventos.push('Ação corretiva registrada ou atualizada.')
    if (atual.evidenciaPosterior !== atualizacao.evidenciaPosterior.trim())
      eventos.push('Referência de evidência posterior atualizada.')
    if (!eventos.length) eventos.push('Tratamento revisado.')

    const salvo = salvarNaoConformidades((lista) =>
      lista.map((item) =>
        item.id !== id
          ? item
          : {
              ...item,
              ...atualizacao,
              acaoCorretiva: atualizacao.acaoCorretiva.trim(),
              evidenciaPosterior: atualizacao.evidenciaPosterior.trim(),
              historico: [
                ...item.historico,
                ...eventos.map((evento, indice) => ({
                  id: `${Date.now()}-${indice}`,
                  quando: new Date().toLocaleString('pt-BR', {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  }),
                  ator: 'Rafael Martins',
                  evento,
                })),
              ],
            },
      ),
    )
    if (!salvo) return
    definirErroTratamento('')
    definirAviso(
      'Tratamento atualizado neste dispositivo. O registro não libera o equipamento automaticamente.',
    )
  }

  function encaminharAutoridade(id: string) {
    const salvo = salvarNaoConformidades((lista) =>
      lista.map((item) =>
        item.id !== id || item.encaminhadaAutoridade
          ? item
          : {
              ...item,
              encaminhadaAutoridade: true,
              historico: [
                ...item.historico,
                {
                  id: `${Date.now()}`,
                  quando: new Date().toLocaleString('pt-BR', {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  }),
                  ator: 'Rafael Martins',
                  evento: 'Encaminhamento registrado para a autoridade responsável.',
                },
              ],
            },
      ),
    )
    if (salvo)
      definirAviso(
        'Encaminhamento registrado neste dispositivo. Envio à autoridade pendente de integração.',
      )
  }

  return {
    abaAtiva,
    definirAbaAtiva,
    inspecoesVisiveis,
    termo,
    definirTermo,
    filtro,
    definirFiltro,
    ultimasOcorrencias,
    termoOcorrencia,
    definirTermoOcorrencia,
    situacaoOcorrencia,
    definirSituacaoOcorrencia,
    equipamentoOcorrencia,
    definirEquipamentoOcorrencia,
    criticidadeOcorrencia,
    definirCriticidadeOcorrencia,
    dataInicioOcorrencia,
    definirDataInicioOcorrencia,
    dataFimOcorrencia,
    definirDataFimOcorrencia,
    opcoesEquipamentosOcorrencias,
    temFiltrosOcorrenciasAtivos,
    limparFiltrosOcorrencias,
    contagens,
    naoConformidadesVisiveis,
    termoNaoConformidade,
    definirTermoNaoConformidade,
    filtroNaoConformidade,
    definirFiltroNaoConformidade,
    contagensNC,
    aviso,
    erroTratamento,
    idExpandido,
    definirIdExpandido,
    atualizarTratamento,
    encaminharAutoridade,
  }
}
