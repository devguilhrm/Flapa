import { useCallback, useEffect, useRef, useState } from 'react'
import { consultarAtribuicoesHoje, agendaCentral } from '../../../../../app/composicao/agenda'
import { modoDemonstracao } from '../../../../../app/composicao/sessao'
import type { Agendamento } from '../../domain/dados'

type Estado =
  | { tipo: 'carregando' }
  | { tipo: 'pronto'; registros: Agendamento[] }
  | { tipo: 'erro'; mensagem: string }

export function useAtribuicoesHoje(nomeUsuario: string) {
  const demonstracao = modoDemonstracao()
  const requisicao = useRef<AbortController | null>(null)
  const [estado, definirEstado] = useState<Estado>({ tipo: 'carregando' })
  const atualizar = useCallback(async () => {
    requisicao.current?.abort()
    const controller = new AbortController()
    requisicao.current = controller
    try {
      const registros = demonstracao
        ? consultarAtribuicoesHoje(nomeUsuario)
        : await agendaCentral.pessoal(new Date(), controller.signal)
      if (!controller.signal.aborted)
        definirEstado({
          tipo: 'pronto',
          registros: registros.filter((item) => item.situacao === 'PENDENTE'),
        })
    } catch (erro) {
      if (!controller.signal.aborted)
        definirEstado({
          tipo: 'erro',
          mensagem: erro instanceof Error ? erro.message : 'Não foi possível consultar a agenda.',
        })
    }
  }, [nomeUsuario, demonstracao])

  useEffect(() => {
    atualizar()
    window.addEventListener('storage', atualizar)
    document.addEventListener('visibilitychange', atualizar)
    return () => {
      requisicao.current?.abort()
      window.removeEventListener('storage', atualizar)
      document.removeEventListener('visibilitychange', atualizar)
    }
  }, [atualizar])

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

  return { estado, atualizar, substituir, demonstracao }
}
