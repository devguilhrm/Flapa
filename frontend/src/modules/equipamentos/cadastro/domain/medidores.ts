export type AplicabilidadeMedidor = 'UNCONFIGURED' | 'NOT_APPLICABLE' | 'OPTIONAL' | 'REQUIRED'
export type ConfiguracaoMedidores = {
  id: string | null
  version: number
  hourMeter: AplicabilidadeMedidor
  odometer: AplicabilidadeMedidor
}

export type ComandoMedidores = {
  id: string
  expectedVersion: number
  hourMeter: Exclude<AplicabilidadeMedidor, 'UNCONFIGURED'>
  odometer: Exclude<AplicabilidadeMedidor, 'UNCONFIGURED'>
  reason: string
}
