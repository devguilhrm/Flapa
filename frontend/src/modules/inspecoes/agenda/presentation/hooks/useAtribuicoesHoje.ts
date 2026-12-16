import { useCallback, useEffect, useRef, useState } from 'react'
import { consultarAtribuicoesHoje, agendaCentral } from '../../../../../app/composicao/agenda'
import { modoDemonstracao } from '../../../../../app/composicao/sessao'
import { diaAgenda, type Agendamento, type PeriodoAgenda } from '../../domain/dados'
import { useGravacoesApi } from '../../../../../lib/useGravacoesApi'

type Estado =
  | { tipo: 'carregando' }
  | { tipo: 'pronto'; registros: Agendamento[] }
  | { tipo: 'erro'; mensagem: string }

export function useAtribuicoesHoje(nomeUsuario: string) {
  const demonstracao = modoDemonstracao()
  const [periodo, definirPeriodo] = useState<PeriodoAgenda>('hoje')
  const [data, definirData] = useState(() => diaAgenda(new Date()))
  const gravacoes = useGravacoesApi()
  const requisicao = useRef<AbortController | null>(null)
  const [estado, definirEstado] = useState<Estado>({ tipo: 'carregando' })
  const atualizar = useCallback(
    async (limpar = false) => {
      if (limpar) definirEstado({ tipo: 'carregando' })
      requisicao.current?.abort()
      const controller = new AbortController()
      requisicao.current = controller
      try {
        const registros = demonstracao
          ? consultarAtribuicoesHoje(nomeUsuario)
          : await agendaCentral.pessoal(new Date(), controller.signal, {
              periodo,
              data,
              frente: '',
            })
        if (!controller.signal.aborted)
          definirEstado({
            tipo: 'pronto',
            registros,
          })
      } catch (erro) {
        if (!controller.signal.aborted)
          definirEstado({
            tipo: 'erro',
            mensagem: erro instanceof Error ? erro.message : 'Não foi possível consultar a agenda.',
          })
      }
    },
    [nomeUsuario, demonstracao, periodo, data],
  )

  useEffect(() => {
    void atualizar(true)
    return () => requisicao.current?.abort()
  }, [atualizar])

  useEffect(() => {
    const recarregar = () => void atualizar()
    window.addEventListener('storage', recarregar)
    document.addEventListener('visibilitychange', recarregar)
    return () => {
      window.removeEventListener('storage', recarregar)
      document.removeEventListener('visibilitychange', recarregar)
    }
  }, [atualizar])

  const gravacaoAnterior = useRef(gravacoes)
  useEffect(() => {
    if (gravacaoAnterior.current !== gravacoes && !demonstracao) void atualizar()
    gravacaoAnterior.current = gravacoes
  }, [atualizar, demonstracao, gravacoes])

  function substituir(registro: Agendamento) {
    definirEstado((atual) =>
      atual.tipo === 'pronto'
        ? {
            tipo: 'pronto',
            registros: atual.registros.map((item) => (item.id === registro.id ? registro : item)),
          }
        : atual,
    )
  }

  return {
    estado,
    atualizar: () => atualizar(),
    substituir,
    demonstracao,
    periodo,
    definirPeriodo,
    data,
    definirData,
  }
}
