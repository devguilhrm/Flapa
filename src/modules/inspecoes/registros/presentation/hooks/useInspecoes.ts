import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { servicoEquipamentos } from '../../../../../app/composicao/equipamentos'
import { inspecoesService } from '../../../../../app/composicao/inspecoes'
import { ocorrenciasService } from '../../../../../app/composicao/ocorrencias'
import type {
  AtualizacaoTratamento,
  SituacaoNaoConformidade,
} from '../../../ocorrencias/domain/dados'
import { inspecoesDemonstrativas } from '../../infrastructure/exemplos'
import {
  filtrosConsultaIniciais,
  temFiltrosConsulta,
  type FiltrosConsulta,
} from '../../domain/filtros'

import {
  consultarGestao,
  remocaoDaConsulta,
  tratamentoOcorrencias,
} from '../../../../../app/composicao/gestao-inspecoes'
import { ErroRegraTratamento } from '../../../ocorrencias/domain/tratamento'
import type { RegistroRemovido } from '../../domain/repositorio'
import {
  adaptarInspecaoDoServico,
  lerAbaParametro,
  lerFiltroInspecao,
  type AbaInspecoes,
  type FiltroInspecao,
} from '../../domain/consulta'

export function useInspecoes() {
  const [removidos, definirRemovidos] = useState(() => remocaoDaConsulta.listar())
  const [ultimaRemocao, definirUltimaRemocao] = useState<
    (RegistroRemovido & { codigo: string }) | null
  >(null)
  const [erroRemocao, definirErroRemocao] = useState('')
  const constaNaConsulta = (tipo: RegistroRemovido['tipo'], id: string) =>
    !removidos.some((item) => item.tipo === tipo && item.id === id)
  function removerRegistro(tipo: RegistroRemovido['tipo'], id: string, codigo: string) {
    try {
      definirRemovidos(remocaoDaConsulta.remover({ tipo, id }))
      definirUltimaRemocao({ tipo, id, codigo })
      definirErroRemocao('')
    } catch {
      definirErroRemocao('Não foi possível remover o registro desta consulta. Tente novamente.')
    }
  }
  function desfazerRemocao() {
    if (!ultimaRemocao) return
    try {
      definirRemovidos(remocaoDaConsulta.restaurar(ultimaRemocao))
      definirUltimaRemocao(null)
      definirErroRemocao('')
    } catch {
      definirErroRemocao('Não foi possível desfazer a remoção. Tente novamente.')
    }
  }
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
  const [filtrosInspecao, definirFiltrosInspecao] =
    useState<FiltrosConsulta>(filtrosConsultaIniciais)
  const [filtrosNaoConformidade, definirFiltrosNaoConformidade] =
    useState<FiltrosConsulta>(filtrosConsultaIniciais)
  const [filtroNaoConformidade, definirFiltroNaoConformidade] = useState<
    'TODAS' | SituacaoNaoConformidade
  >('TODAS')

  const [termoOcorrencia, definirTermoOcorrencia] = useState('')
  const [situacaoOcorrencia, definirSituacaoOcorrencia] = useState<
    'TODAS' | SituacaoNaoConformidade
  >('TODAS')
  const [filtrosOcorrencias, definirFiltrosOcorrencias] =
    useState<FiltrosConsulta>(filtrosConsultaIniciais)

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
    demonstrativas: inspecoesDemonstrativas.filter((item) => constaNaConsulta('inspecao', item.id)),
    registrosDoServico: registrosDoServico.filter((item) => constaNaConsulta('inspecao', item.id)),
    naoConformidades: naoConformidades.filter((item) =>
      constaNaConsulta('nao-conformidade', item.id),
    ),
    frente,
    termo,
    filtro,
    termoNaoConformidade,
    filtroNaoConformidade,
    termoOcorrencia,
    situacaoOcorrencia,
    equipamentoOcorrencia: filtrosOcorrencias.equipamento,
    criticidadeOcorrencia: filtrosOcorrencias.criticidade,
    dataInicioOcorrencia: filtrosOcorrencias.inicio,
    dataFimOcorrencia: filtrosOcorrencias.fim,
    filtrosInspecao,
    filtrosNaoConformidade,
  })

  const temFiltrosInspecao = Boolean(
    termo || filtro !== 'TODAS' || temFiltrosConsulta(filtrosInspecao),
  )
  const temFiltrosNaoConformidade = Boolean(
    termoNaoConformidade ||
      filtroNaoConformidade !== 'TODAS' ||
      temFiltrosConsulta(filtrosNaoConformidade),
  )

  function limparFiltrosInspecao() {
    definirTermo('')
    definirFiltro('TODAS')
    definirFiltrosInspecao(filtrosConsultaIniciais)
  }

  function limparFiltrosNaoConformidade() {
    definirTermoNaoConformidade('')
    definirFiltroNaoConformidade('TODAS')
    definirFiltrosNaoConformidade(filtrosConsultaIniciais)
  }

  const temFiltrosOcorrenciasAtivos = Boolean(
    termoOcorrencia.trim() ||
      situacaoOcorrencia !== 'TODAS' ||
      temFiltrosConsulta(filtrosOcorrencias),
  )

  function limparFiltrosOcorrencias() {
    definirTermoOcorrencia('')
    definirSituacaoOcorrencia('TODAS')
    definirFiltrosOcorrencias(filtrosConsultaIniciais)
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
    ultimaRemocao,
    desfazerRemocao,
    erroRemocao,
    filtrosInspecao,
    definirFiltrosInspecao,
    filtrosNaoConformidade,
    definirFiltrosNaoConformidade,
    opcoesEquipamentosInspecoes,
    temFiltrosInspecao,
    temFiltrosNaoConformidade,
    limparFiltrosInspecao,
    limparFiltrosNaoConformidade,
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
    filtrosOcorrencias,
    definirFiltrosOcorrencias,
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
