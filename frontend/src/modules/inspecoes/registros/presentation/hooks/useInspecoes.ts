import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { servicoEquipamentos } from '../../../../../app/composicao/equipamentos'
import { inspecoesService } from '../../../../../app/composicao/inspecoes'
import {
  ocorrenciasService,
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
    demonstrativas: inspecoesDemonstrativas,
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
