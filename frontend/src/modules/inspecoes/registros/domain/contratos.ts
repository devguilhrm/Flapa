import type { ConsultaInspecoesCentral } from './dados'

export type RepositorioConsultaInspecoes = {
  listar(frenteId: string, signal?: AbortSignal): Promise<ConsultaInspecoesCentral>
}
