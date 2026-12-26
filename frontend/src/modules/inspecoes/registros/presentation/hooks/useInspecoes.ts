import { useGravacoesApi } from '../../../../../lib/useGravacoesApi'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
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
  tratamentoOcorrencias,
} from '../../../../../app/composicao/gestao-inspecoes'
import {
  lerSituacaoTratamento,
  recorteTratamento,
} from '../../../ocorrencias/application/consultar'
import { ErroRegraTratamento } from '../../../ocorrencias/domain/tratamento'
import {
  adaptarInspecaoDoServico,
  lerAbaParametro,
  lerFiltroInspecao,
  type AbaInspecoes,
  type FiltroInspecao,
} from '../../domain/consulta'

export function useInspecoes() {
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
    if (demonstracao || (!termoNaoConformidade.trim() && filtroNaoConformidade === 'TODAS')) {
      definirRecorteNC(null)
      definirErroNC('')
      definirCarregandoNC(false)
      return
    }
    const controller = new AbortController()
    definirCarregandoNC(true)
    definirErroNC('')
    const timer = setTimeout(() => {
      void tratamentoCentral
        .listar(controller.signal, recorteTratamento(termoNaoConformidade, filtroNaoConformidade))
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
  }, [demonstracao, termoNaoConformidade, filtroNaoConformidade, tentativa, gravacoes])
  function definirFiltroNC(campo: 'buscaNC' | 'situacaoNC', valor: string) {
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
  const equipamentosRecorte = new Map(recorte.equipamentos.map((item) => [item.id, item]))
  const frente = parametros.get('frente')
  const {
    inspecoesVisiveis,
    naoConformidadesVisiveis,
    opcoesEquipamentosOcorrencias,
    ultimasOcorrencias,
    contagens,
    contagensNC,
  } = consultarGestao({
    equipamentos,
    demonstrativas: demonstracao ? inspecoesDemonstrativas : [],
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
  })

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
    demonstracao,
    carregando,
    erroConsulta,
    recarregar: () => definirTentativa((valor) => valor + 1),
    atualizarRegistroCentral: (registro: NaoConformidade) => {
      definirNaoConformidades((atuais) =>
        atuais.map((item) => (item.id === registro.id ? registro : item)),
      )
      definirAviso(
        'Tratamento confirmado no servidor. A liberação do equipamento é uma decisão separada.',
      )
    },
    abaAtiva,
    definirAbaAtiva,
    inspecoesVisiveis: temRecorte
      ? carregandoRecorte || erroRecorte
        ? []
        : recorte.inspecoes.map((item) => ({
            ...item,
            equipamento: equipamentosRecorte.get(item.equipamento_id),
          }))
      : inspecoesVisiveis,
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
    naoConformidadesVisiveis:
      !demonstracao && (termoNaoConformidade.trim() || filtroNaoConformidade !== 'TODAS')
        ? carregandoNC || erroNC
          ? []
          : (recorteNC ?? [])
        : naoConformidadesVisiveis,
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
