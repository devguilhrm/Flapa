import { useGravacoesApi } from '../../../../../lib/useGravacoesApi'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { servicoEquipamentos } from '../../../../../app/composicao/equipamentos'
import {
  inspecoesService,
  consultarInspecoesCentrais,
} from '../../../../../app/composicao/inspecoes'
import { modoDemonstracao } from '../../../../../app/composicao/sessao'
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
  const [parametros] = useSearchParams()
  const equipamentosDemo = useMemo(
    () => (demonstracao ? servicoEquipamentos.listar() : []),
    [demonstracao],
  )
  const equipamentos = demonstracao ? equipamentosDemo : central.equipamentos
  const registrosDoServico = useMemo(
    () =>
      demonstracao ? inspecoesService.listar().map(adaptarInspecaoDoServico) : central.inspecoes,
    [demonstracao, central.inspecoes],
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
