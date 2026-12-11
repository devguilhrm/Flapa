import { useCallback, useEffect, useState } from 'react'
import { consultarAtribuicoesHoje } from '../../../../../app/composicao/agenda'
import type { Agendamento } from '../../domain/dados'

type Estado =
  | { tipo: 'carregando' }
  | { tipo: 'pronto'; registros: Agendamento[] }
  | { tipo: 'erro' }

export function useAtribuicoesHoje(nomeUsuario: string) {
  const [estado, definirEstado] = useState<Estado>({ tipo: 'carregando' })
  const atualizar = useCallback(() => {
    try {
      definirEstado({ tipo: 'pronto', registros: consultarAtribuicoesHoje(nomeUsuario) })
    } catch {
      definirEstado({ tipo: 'erro' })
    }
  }, [nomeUsuario])

  useEffect(() => {
    atualizar()
    window.addEventListener('storage', atualizar)
    document.addEventListener('visibilitychange', atualizar)
    return () => {
      window.removeEventListener('storage', atualizar)
      document.removeEventListener('visibilitychange', atualizar)
    }
  }, [atualizar])

  return { estado, atualizar }
}
