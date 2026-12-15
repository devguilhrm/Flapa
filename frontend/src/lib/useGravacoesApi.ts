import { useSyncExternalStore } from 'react'
import { observarGravacoesApi, versaoGravacoesApi } from './gravacoes-api'

export function useGravacoesApi() {
  return useSyncExternalStore(observarGravacoesApi, versaoGravacoesApi)
}
