import { useEffect, useState } from 'react'
import { consultarHistoricoFrota } from '../../../../../app/composicao/indicadores'
import type { FiltrosEquipamentos } from '../../../cadastro/domain/filtros'
import type { PeriodoCalendario } from '../../domain/dados'

export function useHistoricoFrota(
  filtros: FiltrosEquipamentos,
  busca: string,
  periodo: PeriodoCalendario,
) {
  const [dados, definirDados] = useState<ReturnType<typeof consultarHistoricoFrota>>()
  const [erro, definirErro] = useState('')
  useEffect(() => {
    function atualizar() {
      try {
        definirDados(consultarHistoricoFrota(filtros, busca, periodo))
        definirErro('')
      } catch (falha) {
        definirDados(undefined)
        definirErro(
          falha instanceof Error
            ? falha.message
            : 'Não foi possível consultar os eventos da frota.',
        )
      }
    }
    atualizar()
    window.addEventListener('focus', atualizar)
    window.addEventListener('storage', atualizar)
    return () => {
      window.removeEventListener('focus', atualizar)
      window.removeEventListener('storage', atualizar)
    }
  }, [filtros, busca, periodo.inicio, periodo.fim])
  return { dados, erro }
}
