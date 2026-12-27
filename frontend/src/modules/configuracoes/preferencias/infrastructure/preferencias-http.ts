import { requisitarApi } from '../../../../lib/api'
import type { RepositorioPreferenciasCentrais } from '../domain/contratos'
export const preferenciasHttp: RepositorioPreferenciasCentrais = {
  obter: (signal) => requisitarApi('notifications/preferences', { signal }),
  salvar: (expectedVersion, valores) =>
    requisitarApi('notifications/preferences', {
      method: 'POST',
      body: JSON.stringify({ expectedVersion, ...valores }),
    }),
}
