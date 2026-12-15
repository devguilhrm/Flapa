import { useGravacoesApi } from '../../../../../lib/useGravacoesApi'
import { useEffect, useState } from 'react'
import { agendaCentral } from '../../../../../app/composicao/agenda'
import type { Agendamento, ResponsavelAgenda } from '../../../../inspecoes/api/domain'

export function usePlanejamentoCentral(dia: string) {
  const gravacoes = useGravacoesApi()
  const [registros, definirRegistros] = useState<Agendamento[]>([])
  const [responsaveis, definirResponsaveis] = useState<ResponsavelAgenda[]>([])
  const [erro, definirErro] = useState('')
  const [carregando, definirCarregando] = useState(true)
  const [tentativa, definirTentativa] = useState(0)
  useEffect(() => {
    const atualizar = () => definirTentativa((atual) => atual + 1)
    window.addEventListener('focus', atualizar)
    window.addEventListener('flapa:agenda-alterada', atualizar)
    return () => {
      window.removeEventListener('focus', atualizar)
      window.removeEventListener('flapa:agenda-alterada', atualizar)
    }
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    definirCarregando(true)
    definirErro('')
    definirRegistros([])
    void Promise.all([
      agendaCentral.listar(
        { periodo: 'semana', data: '', frente: '' },
        new Date(`${dia}T12:00:00-03:00`),
        controller.signal,
      ),
      agendaCentral.referencias(controller.signal),
    ])
      .then(([itens, referencias]) => {
        if (controller.signal.aborted) return
        definirRegistros(itens)
        definirResponsaveis(referencias.responsaveis)
      })
      .catch((falha: unknown) => {
        if (!controller.signal.aborted)
          definirErro(
            falha instanceof Error ? falha.message : 'Não foi possível consultar a agenda central.',
          )
      })
      .finally(() => {
        if (!controller.signal.aborted) definirCarregando(false)
      })
    return () => controller.abort()
  }, [dia, tentativa, gravacoes])
  return {
    registros,
    responsaveis,
    erro,
    carregando,
    atualizar: () => window.dispatchEvent(new Event('flapa:agenda-alterada')),
  }
}
