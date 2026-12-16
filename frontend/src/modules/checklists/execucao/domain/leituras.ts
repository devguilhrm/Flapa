export type LeituraEquipamento = {
  meter: 'HOUR_METER' | 'ODOMETER'
  value: string
  equipmentId: string
  orderId: string
  revisionId: string
  preparationId: string
  workFrontId: string
  observedAt: string
  receivedAt: string
}
