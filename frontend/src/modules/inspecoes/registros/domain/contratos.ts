import type { ConsultaInspecoesCentral } from './dados'

export type ConsultaOrdens = {
  q?: string
  status?: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'
  equipmentId?: string
  from?: string
  to?: string
  sort?: 'oldest' | 'latest'
}

export type RepositorioConsultaInspecoes = {
  listar(
    frenteId: string,
    signal?: AbortSignal,
    consulta?: ConsultaOrdens,
  ): Promise<ConsultaInspecoesCentral>
}
