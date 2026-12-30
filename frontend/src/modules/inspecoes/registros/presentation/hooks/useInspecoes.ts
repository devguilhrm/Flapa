import { useOcorrenciasCentrais } from './useOcorrenciasCentrais'
import { useGravacoesApi } from '../../../../../lib/useGravacoesApi'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { servicoEquipamentos } from '../../../../../app/composicao/equipamentos'
import {
  inspecoesService,
  consultarInspecoesCentrais,
} from '../../../../../app/composicao/inspecoes'
import { modoDemonstracao } from '../../../../../app/composicao/sessao'
import { recorteConsultaOrdens } from '../../application/consultar-central'
import type { ConsultaInspecoesCentral } from '../../domain/dados'
import type { NaoConformidade } from '../../../ocorrencias/domain/dados'
import {
  ocorrenciasService,
  tratamentoCentral,
  type AtualizacaoTratamento,
  type CriticidadeNaoConformidade,
  type SituacaoNaoConformidade,
} from '../../../../../app/composicao/ocorrencias'
import { inspecoesDemonstrativas } from '../../infrastructure/exemplos'
export type {
  CriticidadeNaoConformidade,
  SituacaoNaoConformidade,
} from '../../../../../app/composicao/ocorrencias'
export { rotulosCriticidade, rotulosNaoConformidade, rotulosSituacao } from '../../domain/consulta'
export type { AbaInspecoes, FiltroInspecao } from '../../domain/consulta'

import {
  consultarGestao,
  consultarCampoNaGestao,
  remocaoDaConsulta,
  tratamentoOcorrencias,
} from '../../../../../app/composicao/gestao-inspecoes'
import {
  lerSituacaoTratamento,
  recorteTratamento,
  periodoTratamento,
} from '../../../ocorrencias/application/consultar'
import {
  filtrosConsultaIniciais,
  temFiltrosConsulta,
  type FiltrosConsulta,
} from '../../domain/filtros'
import type { RegistroRemovido } from '../../domain/repositorio'
import { ErroRegraTratamento } from '../../../ocorrencias/domain/tratamento'
import {
  adaptarInspecaoDoServico,
  lerAbaParametro,
  lerFiltroInspecao,
  type AbaInspecoes,
  type FiltroInspecao,
} from '../../domain/consulta'

export function useInspecoes() {
  const [removidos, definirRemovidos] = useState(() => {
    try {
      return { itens: remocaoDaConsulta.listar(), erro: '' }
    } catch {
      return {
        itens: [] as RegistroRemovido[],
        erro: 'Não foi possível ler os registros ocultos desta sessão.',
      }
    }
  })
  const [ultimaRemocao, definirUltimaRemocao] = useState<
    (RegistroRemovido & { codigo: string }) | null
  >(null)
  function constaNaConsulta(tipo: RegistroRemovido['tipo'], id: string) {
    return !removidos.itens.some((item) => item.tipo === tipo && item.id === id)
  }
  function removerRegistro(tipo: RegistroRemovido['tipo'], id: string, codigo: string) {
    try {
      definirRemovidos({ itens: remocaoDaConsulta.remover({ tipo, id }), erro: '' })
      definirUltimaRemocao({ tipo, id, codigo })
    } catch {
      definirRemovidos((atual) => ({
        ...atual,
        erro: 'Não foi possível ocultar o registro nesta sessão.',
      }))
    }
  }
  function desfazerRemocao() {
    if (!ultimaRemocao) return
    try {
      definirRemovidos({ itens: remocaoDaConsulta.restaurar(ultimaRemocao), erro: '' })
      definirUltimaRemocao(null)
    } catch {
      definirRemovidos((atual) => ({ ...atual, erro: 'Não foi possível desfazer a ocultação.' }))
    }
  }
  const [filtrosInspecao, definirFiltrosInspecaoLocal] =
    useState<FiltrosConsulta>(filtrosConsultaIniciais)
  const [filtrosNaoConformidade, definirFiltrosNaoConformidadeLocal] =
    useState<FiltrosConsulta>(filtrosConsultaIniciais)
  const navegar = useNavigate()
  const gravacoes = useGravacoesApi()
  const demonstracao = modoDemonstracao()
  const [central, definirCentral] = useState<ConsultaInspecoesCentral>({
    equipamentos: [],
    inspecoes: [],
  })
  const [carregando, definirCarregando] = useState(!demonstracao)
  const [erroConsulta, definirErroConsulta] = useState('')
  const [tentativa, definirTentativa] = useState(0)
  useEffect(() => {
    if (demonstracao) return
    const controller = new AbortController()
    definirCarregando(true)
    definirErroConsulta('')
    void Promise.all([
      consultarInspecoesCentrais(controller.signal),
      tratamentoCentral.listar(controller.signal),
    ])
      .then(([resultado, ocorrencias]) => {
        if (!controller.signal.aborted) {
          definirCentral(resultado)
          definirNaoConformidades(ocorrencias)
        }
      })
      .catch((erro: unknown) => {
        if (!controller.signal.aborted)
          definirErroConsulta(
            erro instanceof Error ? erro.message : 'Não foi possível consultar inspeções.',
          )
      })
      .finally(() => {
        if (!controller.signal.aborted) definirCarregando(false)
      })
    return () => controller.abort()
  }, [demonstracao, tentativa, gravacoes])
  const [parametros, definirParametros] = useSearchParams()
  const ocorrenciasCentrais = useOcorrenciasCentrais(
    parametros,
    !demonstracao,
    gravacoes,
    tentativa,
  )
  const inicioNC = parametros.get('inicioNC') ?? ''
  const fimNC = parametros.get('fimNC') ?? ''
  const equipamentoNC = parametros.get('equipamentoNC') ?? ''
  const criticidadeNC = parametros.get('criticidadeNC') ?? ''
  const severidadeNC = new Map<string, 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'>([
    ['BAIXA', 'LOW'],
    ['MEDIA', 'MEDIUM'],
    ['ALTA', 'HIGH'],
    ['CRITICA', 'CRITICAL'],
  ]).get(criticidadeNC)
  const equipamentosDemo = useMemo(
    () => (demonstracao ? servicoEquipamentos.listar() : []),
    [demonstracao],
  )
  const equipamentos = demonstracao ? equipamentosDemo : central.equipamentos
  const [abaAtiva, definirAbaAtiva] = useState<AbaInspecoes>(() =>
    lerAbaParametro(parametros.get('aba')),
  )
  const [termo, definirTermo] = useState(parametros.get('busca') ?? '')
  const equipamentoOrdem = parametros.get('equipamentoId') ?? ''
  const inicioOrdem = parametros.get('inicio') ?? ''
  const fimOrdem = parametros.get('fim') ?? ''
  const ordemLista = parametros.get('ordem') === 'latest' ? 'latest' : 'oldest'
  const [recorte, definirRecorte] = useState<ConsultaInspecoesCentral>({
    equipamentos: [],
    inspecoes: [],
  })
  const [carregandoRecorte, definirCarregandoRecorte] = useState(false)
  const [erroRecorte, definirErroRecorte] = useState('')
  const [filtro, definirFiltro] = useState<FiltroInspecao>(() =>
    lerFiltroInspecao(parametros.get('situacao')),
  )
  const [termoNaoConformidade, definirTermoNaoConformidade] = useState(
    parametros.get('buscaNC') ?? '',
  )
  const [filtroNaoConformidade, definirFiltroNaoConformidade] = useState<
    'TODAS' | SituacaoNaoConformidade
  >(() => lerSituacaoTratamento(parametros.get('situacaoNC')))
  const [recorteNC, definirRecorteNC] = useState<NaoConformidade[] | null>(null)
  const [erroNC, definirErroNC] = useState('')
  const [carregandoNC, definirCarregandoNC] = useState(false)
  useEffect(() => {
    definirTermoNaoConformidade(parametros.get('buscaNC') ?? '')
    definirFiltroNaoConformidade(lerSituacaoTratamento(parametros.get('situacaoNC')))
  }, [parametros])
  useEffect(() => {
    if (
      demonstracao ||
      (!termoNaoConformidade.trim() &&
        filtroNaoConformidade === 'TODAS' &&
        !inicioNC &&
        !fimNC &&
        !equipamentoNC &&
        !criticidadeNC)
    ) {
      definirRecorteNC(null)
      definirErroNC('')
      definirCarregandoNC(false)
      return
    }
    const controller = new AbortController()
    definirCarregandoNC(true)
    definirErroNC('')
    const timer = setTimeout(() => {
      void Promise.resolve()
        .then(() =>
          tratamentoCentral.listar(controller.signal, {
            ...recorteTratamento(termoNaoConformidade, filtroNaoConformidade),
            ...periodoTratamento(inicioNC, fimNC),
            ...(equipamentoNC ? { equipmentId: equipamentoNC } : {}),
            ...(severidadeNC ? { severity: severidadeNC } : {}),
          }),
        )
        .then((itens) => {
          if (!controller.signal.aborted) definirRecorteNC(itens)
        })
        .catch((erro: unknown) => {
          if (!controller.signal.aborted)
            definirErroNC(erro instanceof Error ? erro.message : 'Não foi possível consultar NCs.')
        })
        .finally(() => {
          if (!controller.signal.aborted) definirCarregandoNC(false)
        })
    }, 180)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [
    demonstracao,
    termoNaoConformidade,
    filtroNaoConformidade,
    inicioNC,
    fimNC,
    equipamentoNC,
    criticidadeNC,
    severidadeNC,
    tentativa,
    gravacoes,
  ])
  function definirFiltroNC(campo: 'buscaNC' | 'situacaoNC' | 'inicioNC' | 'fimNC', valor: string) {
    const novos = new URLSearchParams(parametros)
    if (valor && valor !== 'TODAS') novos.set(campo, valor)
    else novos.delete(campo)
    definirParametros(novos, { replace: true })
  }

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

  const [naoConformidades, definirNaoConformidades] = useState(() =>
    demonstracao ? ocorrenciasService.listar() : [],
  )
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

  const temRecorte =
    !demonstracao &&
    Boolean(
      termo.trim() ||
        filtro !== 'TODAS' ||
        equipamentoOrdem ||
        inicioOrdem ||
        fimOrdem ||
        ordemLista === 'latest',
    )
  useEffect(() => {
    if (!temRecorte) return
    const controller = new AbortController()
    definirCarregandoRecorte(true)
    definirErroRecorte('')
    const timer = setTimeout(async () => {
      try {
        const consulta = recorteConsultaOrdens(
          termo,
          filtro,
          equipamentoOrdem,
          inicioOrdem,
          fimOrdem,
          ordemLista,
        )
        const resultado = await consultarInspecoesCentrais(controller.signal, consulta)
        if (!controller.signal.aborted) definirRecorte(resultado)
      } catch (erro) {
        if (!controller.signal.aborted)
          definirErroRecorte(
            erro instanceof Error ? erro.message : 'Não foi possível consultar as ordens.',
          )
      } finally {
        if (!controller.signal.aborted) definirCarregandoRecorte(false)
      }
    }, 180)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [
    temRecorte,
    termo,
    filtro,
    equipamentoOrdem,
    inicioOrdem,
    fimOrdem,
    ordemLista,
    gravacoes,
    tentativa,
  ])

  const registrosDoServico = useMemo(
    () =>
      demonstracao ? inspecoesService.listar().map(adaptarInspecaoDoServico) : central.inspecoes,
    [demonstracao, central.inspecoes],
  )
  function definirFiltroOrdem(
    campo: 'busca' | 'situacao' | 'equipamentoId' | 'inicio' | 'fim' | 'ordem',
    valor: string,
  ) {
    const novos = new URLSearchParams(parametros)
    if (valor) novos.set(campo, valor)
    else novos.delete(campo)
    definirParametros(novos, { replace: true })
  }
  function alterarFiltros(campo: 'ordens' | 'nc' | 'ocorrencias', filtros: FiltrosConsulta) {
    if (demonstracao) {
      if (campo === 'ordens') definirFiltrosInspecaoLocal(filtros)
      else if (campo === 'nc') definirFiltrosNaoConformidadeLocal(filtros)
      else {
        definirEquipamentoOcorrencia(filtros.equipamento)
        definirCriticidadeOcorrencia(filtros.criticidade)
        definirDataInicioOcorrencia(filtros.inicio)
        definirDataFimOcorrencia(filtros.fim)
      }
      return
    }
    const novos = new URLSearchParams(parametros)
    const nomes =
      campo === 'ordens'
        ? ['equipamentoId', '', 'inicio', 'fim']
        : campo === 'nc'
          ? ['equipamentoNC', 'criticidadeNC', 'inicioNC', 'fimNC']
          : ['equipamentoOcorrencia', 'criticidadeOcorrencia', 'inicioOcorrencia', 'fimOcorrencia']
    const valores = [filtros.equipamento, filtros.criticidade, filtros.inicio, filtros.fim]
    nomes.forEach((nome, indice) => {
      if (!nome) return
      const valor = valores[indice]
      if (valor && valor !== 'TODOS' && valor !== 'TODAS') novos.set(nome, valor)
      else novos.delete(nome)
    })
    definirParametros(novos, { replace: true })
  }
  function limparFiltrosConsulta(campo: 'ordens' | 'nc') {
    if (demonstracao) {
      if (campo === 'ordens') {
        definirTermo('')
        definirFiltro('TODAS')
        definirFiltrosInspecaoLocal(filtrosConsultaIniciais)
      } else {
        definirTermoNaoConformidade('')
        definirFiltroNaoConformidade('TODAS')
        definirFiltrosNaoConformidadeLocal(filtrosConsultaIniciais)
      }
      return
    }
    const novos = new URLSearchParams(parametros)
    const nomes =
      campo === 'ordens'
        ? ['busca', 'situacao', 'equipamentoId', 'inicio', 'fim', 'ordem']
        : ['buscaNC', 'situacaoNC', 'equipamentoNC', 'criticidadeNC', 'inicioNC', 'fimNC']
    nomes.forEach((nome) => novos.delete(nome))
    definirParametros(novos, { replace: true })
  }
  const equipamentosRecorte = new Map(recorte.equipamentos.map((item) => [item.id, item]))
  const frente = parametros.get('frente')
  const {
    inspecoesVisiveis,
    naoConformidadesVisiveis,
    opcoesEquipamentosOcorrencias,
    ultimasOcorrencias,
    contagens,
    contagensNC,
    opcoesEquipamentosInspecoes,
  } = consultarGestao({
    equipamentos,
    demonstrativas: demonstracao ? [...consultarCampoNaGestao(), ...inspecoesDemonstrativas] : [],
    registrosDoServico,
    naoConformidades,
    frente: demonstracao ? frente : null,
    termo: demonstracao ? termo : '',
    filtro: demonstracao ? filtro : 'TODAS',
    termoNaoConformidade,
    filtroNaoConformidade,
    termoOcorrencia,
    situacaoOcorrencia,
    equipamentoOcorrencia,
    criticidadeOcorrencia,
    dataInicioOcorrencia,
    dataFimOcorrencia,
    filtrosInspecao: demonstracao ? filtrosInspecao : undefined,
    filtrosNaoConformidade: demonstracao ? filtrosNaoConformidade : undefined,
  })

  const temFiltrosOcorrenciasAtivos = Boolean(
    termoOcorrencia.trim() ||
      situacaoOcorrencia !== 'TODAS' ||
      equipamentoOcorrencia !== 'TODOS' ||
      criticidadeOcorrencia !== 'TODAS' ||
      dataInicioOcorrencia ||
      dataFimOcorrencia,
  )

  function definirParametroOcorrencia(campo: string, valor: string) {
    const novos = new URLSearchParams(parametros)
    if (valor && !['TODAS', 'TODOS'].includes(valor)) novos.set(campo, valor)
    else novos.delete(campo)
    definirParametros(novos, { replace: true })
  }
  function limparFiltrosOcorrencias() {
    if (!demonstracao) {
      const novos = new URLSearchParams(parametros)
      for (const campo of [
        'buscaOcorrencia',
        'situacaoOcorrencia',
        'equipamentoOcorrencia',
        'criticidadeOcorrencia',
        'inicioOcorrencia',
        'fimOcorrencia',
      ])
        novos.delete(campo)
      definirParametros(novos, { replace: true })
      return
    }
    definirTermoOcorrencia('')
    definirSituacaoOcorrencia('TODAS')
    definirEquipamentoOcorrencia('TODOS')
    definirCriticidadeOcorrencia('TODAS')
    definirDataInicioOcorrencia('')
    definirDataFimOcorrencia('')
  }

  function atualizarTratamento(id: string, atualizacao: AtualizacaoTratamento) {
    try {
      const itens = tratamentoOcorrencias.atualizar(id, atualizacao)
      if (!itens) return
      definirNaoConformidades(itens)
      definirErroTratamento('')
      definirAviso(
        'Tratamento atualizado neste dispositivo. O registro não libera o equipamento automaticamente.',
      )
    } catch (erro) {
      definirErroTratamento(
        erro instanceof ErroRegraTratamento
          ? erro.message
          : 'Não foi possível salvar as alterações neste dispositivo.',
      )
    }
  }
  function encaminharAutoridade(id: string) {
    try {
      const itens = tratamentoOcorrencias.encaminhar(id)
      definirNaoConformidades(itens)
      definirAviso(
        'Encaminhamento registrado neste dispositivo. Envio à autoridade pendente de integração.',
      )
    } catch {
      definirErroTratamento('Não foi possível salvar as alterações neste dispositivo.')
    }
  }

  return {
    removerRegistro,
    desfazerRemocao,
    ultimaRemocao,
    erroRemocao: removidos.erro,
    totalOcultos: removidos.itens.length,
    mostrarRegistrosOcultos: () => {
      try {
        definirRemovidos({ itens: remocaoDaConsulta.restaurarTodos(), erro: '' })
        definirUltimaRemocao(null)
      } catch {
        definirRemovidos((atual) => ({
          ...atual,
          erro: 'Não foi possível restaurar os registros ocultos.',
        }))
      }
    },
    filtrosInspecao: demonstracao
      ? filtrosInspecao
      : {
          equipamento: equipamentoOrdem || 'TODOS',
          criticidade: 'TODAS' as const,
          inicio: inicioOrdem,
          fim: fimOrdem,
        },
    definirFiltrosInspecao: (filtros: FiltrosConsulta) => alterarFiltros('ordens', filtros),
    filtrosNaoConformidade: demonstracao
      ? filtrosNaoConformidade
      : {
          equipamento: equipamentoNC || 'TODOS',
          criticidade: (criticidadeNC || 'TODAS') as FiltrosConsulta['criticidade'],
          inicio: inicioNC,
          fim: fimNC,
        },
    definirFiltrosNaoConformidade: (filtros: FiltrosConsulta) => alterarFiltros('nc', filtros),
    filtrosOcorrencias: demonstracao
      ? {
          equipamento: equipamentoOcorrencia,
          criticidade: criticidadeOcorrencia,
          inicio: dataInicioOcorrencia,
          fim: dataFimOcorrencia,
        }
      : {
          equipamento: ocorrenciasCentrais.equipamento,
          criticidade: ocorrenciasCentrais.criticidade,
          inicio: ocorrenciasCentrais.inicio,
          fim: ocorrenciasCentrais.fim,
        },
    definirFiltrosOcorrencias: (filtros: FiltrosConsulta) => alterarFiltros('ocorrencias', filtros),
    opcoesEquipamentosInspecoes: demonstracao
      ? opcoesEquipamentosInspecoes
      : equipamentos.map((item) => ({ id: item.id, frota: item.frota, equipamento: item.modelo })),
    temFiltrosInspecao: demonstracao
      ? Boolean(termo || filtro !== 'TODAS' || temFiltrosConsulta(filtrosInspecao))
      : temRecorte,
    temFiltrosNaoConformidade: demonstracao
      ? Boolean(
          termoNaoConformidade ||
            filtroNaoConformidade !== 'TODAS' ||
            temFiltrosConsulta(filtrosNaoConformidade),
        )
      : Boolean(
          termoNaoConformidade ||
            filtroNaoConformidade !== 'TODAS' ||
            inicioNC ||
            fimNC ||
            equipamentoNC ||
            criticidadeNC,
        ),
    limparFiltrosInspecao: () => limparFiltrosConsulta('ordens'),
    limparFiltrosNaoConformidade: () => limparFiltrosConsulta('nc'),
    demonstracao,
    carregando,
    erroConsulta,
    recarregar: () => definirTentativa((valor) => valor + 1),
    atualizarRegistroCentral: (registro: NaoConformidade) => {
      definirTentativa((valor) => valor + 1)
      definirNaoConformidades((atuais) =>
        atuais.map((item) => (item.id === registro.id ? registro : item)),
      )
      definirAviso(
        'Tratamento confirmado no servidor. A liberação do equipamento é uma decisão separada.',
      )
    },
    abaAtiva,
    definirAbaAtiva: (aba: AbaInspecoes) => {
      const novos = new URLSearchParams(parametros)
      novos.set('aba', aba)
      definirParametros(novos, { replace: true })
    },
    inspecoesVisiveis: (temRecorte
      ? carregandoRecorte || erroRecorte
        ? []
        : recorte.inspecoes.map((item) => ({
            ...item,
            equipamento: equipamentosRecorte.get(item.equipamento_id),
          }))
      : inspecoesVisiveis
    ).filter((item) => constaNaConsulta('inspecao', item.id)),
    consultaOrdensPendente: temRecorte && carregandoRecorte,
    erroConsultaOrdens: temRecorte ? erroRecorte : '',
    equipamentoOrdem,
    inicioOrdem,
    fimOrdem,
    ordemLista,
    equipamentosOrdens: [...new Map(equipamentos.map((item) => [item.id, item])).values()],
    definirFiltroOrdem,
    termo,
    definirTermo: demonstracao
      ? definirTermo
      : (valor: string) => definirFiltroOrdem('busca', valor),
    filtro,
    definirFiltro: demonstracao
      ? definirFiltro
      : (valor: FiltroInspecao) => definirFiltroOrdem('situacao', valor === 'TODAS' ? '' : valor),
    ultimasOcorrencias: demonstracao ? ultimasOcorrencias : ocorrenciasCentrais.itens,
    consultaOcorrenciasPendente: ocorrenciasCentrais.carregando,
    erroConsultaOcorrencias: ocorrenciasCentrais.erro,
    abrirOcorrencia: (id: string) => {
      if (demonstracao) {
        definirIdExpandido(id)
        definirAbaAtiva('nao-conformidades')
        return
      }
      const item = ocorrenciasCentrais.itens.find((item) => item.id === id)
      if (item?.naoConformidadeId) navegar(`/nao-conformidades/${item.naoConformidadeId}`)
      else if (item?.ordemId)
        navegar(`/inspecoes/${item.ordemId}/checklist?revisaoId=${item.revisaoId}`)
    },
    termoOcorrencia: demonstracao ? termoOcorrencia : ocorrenciasCentrais.termo,
    definirTermoOcorrencia: demonstracao
      ? definirTermoOcorrencia
      : (valor: string) => definirParametroOcorrencia('buscaOcorrencia', valor),
    situacaoOcorrencia: demonstracao ? situacaoOcorrencia : ocorrenciasCentrais.situacao,
    definirSituacaoOcorrencia: demonstracao
      ? definirSituacaoOcorrencia
      : (valor: 'TODAS' | SituacaoNaoConformidade) =>
          definirParametroOcorrencia('situacaoOcorrencia', valor),
    equipamentoOcorrencia: demonstracao ? equipamentoOcorrencia : ocorrenciasCentrais.equipamento,
    definirEquipamentoOcorrencia: demonstracao
      ? definirEquipamentoOcorrencia
      : (valor: string) => definirParametroOcorrencia('equipamentoOcorrencia', valor),
    criticidadeOcorrencia: demonstracao ? criticidadeOcorrencia : ocorrenciasCentrais.criticidade,
    definirCriticidadeOcorrencia: demonstracao
      ? definirCriticidadeOcorrencia
      : (valor: 'TODAS' | CriticidadeNaoConformidade) =>
          definirParametroOcorrencia('criticidadeOcorrencia', valor),
    definirPeriodoOcorrencias: (inicio: string, fim: string) => {
      if (demonstracao) {
        definirDataInicioOcorrencia(inicio)
        definirDataFimOcorrencia(fim)
        return
      }
      const novos = new URLSearchParams(parametros)
      if (inicio) novos.set('inicioOcorrencia', inicio)
      else novos.delete('inicioOcorrencia')
      if (fim) novos.set('fimOcorrencia', fim)
      else novos.delete('fimOcorrencia')
      definirParametros(novos, { replace: true })
    },
    dataInicioOcorrencia: demonstracao ? dataInicioOcorrencia : ocorrenciasCentrais.inicio,
    definirDataInicioOcorrencia: demonstracao
      ? definirDataInicioOcorrencia
      : (valor: string) => definirParametroOcorrencia('inicioOcorrencia', valor),
    dataFimOcorrencia: demonstracao ? dataFimOcorrencia : ocorrenciasCentrais.fim,
    definirDataFimOcorrencia: demonstracao
      ? definirDataFimOcorrencia
      : (valor: string) => definirParametroOcorrencia('fimOcorrencia', valor),
    opcoesEquipamentosOcorrencias: demonstracao
      ? opcoesEquipamentosOcorrencias
      : equipamentos.map((item) => ({ id: item.id, frota: item.frota, equipamento: item.modelo })),
    temFiltrosOcorrenciasAtivos: demonstracao
      ? temFiltrosOcorrenciasAtivos
      : [
          'buscaOcorrencia',
          'situacaoOcorrencia',
          'equipamentoOcorrencia',
          'criticidadeOcorrencia',
          'inicioOcorrencia',
          'fimOcorrencia',
        ].some((campo) => parametros.has(campo)),
    limparFiltrosOcorrencias,
    contagens,
    naoConformidadesVisiveis: (!demonstracao &&
    (termoNaoConformidade.trim() ||
      filtroNaoConformidade !== 'TODAS' ||
      inicioNC ||
      fimNC ||
      equipamentoNC ||
      criticidadeNC)
      ? carregandoNC || erroNC
        ? []
        : (recorteNC ?? [])
      : naoConformidadesVisiveis
    ).filter((item) => constaNaConsulta('nao-conformidade', item.id)),
    inicioNC,
    fimNC,
    definirPeriodoNC: (campo: 'inicioNC' | 'fimNC', valor: string) => definirFiltroNC(campo, valor),
    consultaNCPendente: carregandoNC,
    erroConsultaNC: erroNC,
    termoNaoConformidade,
    definirTermoNaoConformidade: demonstracao
      ? definirTermoNaoConformidade
      : (valor: string) => definirFiltroNC('buscaNC', valor),
    filtroNaoConformidade,
    definirFiltroNaoConformidade: demonstracao
      ? definirFiltroNaoConformidade
      : (valor: 'TODAS' | SituacaoNaoConformidade) => definirFiltroNC('situacaoNC', valor),
    contagensNC,
    aviso,
    erroTratamento,
    idExpandido,
    definirIdExpandido,
    atualizarTratamento,
    encaminharAutoridade,
  }
}
