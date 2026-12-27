import { useEffect, useState } from 'react'
import { consultarOcorrenciasCentrais } from '../../../../../app/composicao/gestao-inspecoes'
import {
  periodoTratamento,
  recorteTratamento,
  lerSituacaoTratamento,
} from '../../../ocorrencias/application/consultar'
import type { OcorrenciaInspecao } from '../../domain/ocorrencia'
import type { CriticidadeNaoConformidade } from '../../../ocorrencias/domain/dados'

export function useOcorrenciasCentrais(
  parametros: URLSearchParams,
  ativo: boolean,
  gravacoes: number,
  tentativa: number,
) {
  const termo = parametros.get('buscaOcorrencia') ?? ''
  const situacao = lerSituacaoTratamento(parametros.get('situacaoOcorrencia'))
  const equipamento = parametros.get('equipamentoOcorrencia') ?? 'TODOS'
  const valorCriticidade = parametros.get('criticidadeOcorrencia')
  const criticidade: 'TODAS' | CriticidadeNaoConformidade =
    valorCriticidade && ['BAIXA', 'MEDIA', 'ALTA', 'CRITICA'].includes(valorCriticidade)
      ? (valorCriticidade as CriticidadeNaoConformidade)
      : 'TODAS'
  const inicio = parametros.get('inicioOcorrencia') ?? ''
  const fim = parametros.get('fimOcorrencia') ?? ''
  const [itens, definirItens] = useState<OcorrenciaInspecao[]>([])
  const [erro, definirErro] = useState('')
  const [carregando, definirCarregando] = useState(ativo)
  useEffect(() => {
    if (!ativo) return
    const controller = new AbortController()
    definirCarregando(true)
    definirErro('')
    const timer = setTimeout(async () => {
      try {
        const severidades = {
          BAIXA: 'LOW',
          MEDIA: 'MEDIUM',
          ALTA: 'HIGH',
          CRITICA: 'CRITICAL',
        } as const
        const resultado = await consultarOcorrenciasCentrais(
          {
            ...recorteTratamento(termo, situacao),
            ...periodoTratamento(inicio, fim),
            ...(equipamento !== 'TODOS' ? { equipmentId: equipamento } : {}),
            ...(criticidade !== 'TODAS' ? { severity: severidades[criticidade] } : {}),
          },
          controller.signal,
        )
        if (!controller.signal.aborted) definirItens(resultado)
      } catch (falha) {
        if (!controller.signal.aborted)
          definirErro(
            falha instanceof Error ? falha.message : 'Não foi possível consultar ocorrências.',
          )
      } finally {
        if (!controller.signal.aborted) definirCarregando(false)
      }
    }, 180)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [ativo, termo, situacao, equipamento, criticidade, inicio, fim, gravacoes, tentativa])
  return {
    itens: carregando || erro ? [] : itens,
    erro,
    carregando,
    termo,
    situacao,
    equipamento,
    criticidade,
    inicio,
    fim,
  }
}
