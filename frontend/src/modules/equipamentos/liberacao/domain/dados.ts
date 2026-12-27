export type DecisaoUso = {
  id: string
  equipmentId: string
  revisionId: string
  orderId: string
  actorName: string
  equipmentVersion: number
  released: boolean
  reason: string
  decidedAt: string
}
export type EstadoUso = {
  equipmentId: string
  equipmentVersion: number
  state: 'UNRECORDED' | 'BLOCKED' | 'RELEASED'
  reason: string
  evaluatedAt: string
  latestDecision: DecisaoUso | null
  history: { items: DecisaoUso[]; total: number; hasNext: boolean }
}
export type ComandoUso = {
  id: string
  equipmentId: string
  revisionId: string
  expectedEquipmentVersion: number
  released: boolean
  reason: string
}
export type TransporteUso = {
  consultar(id: string, signal?: AbortSignal): Promise<EstadoUso>
  decidir(comando: ComandoUso): Promise<DecisaoUso>
}
export type PendenciaUso = {
  ler(chave: string): ComandoUso | null
  guardar(chave: string, comando: ComandoUso): void
  remover(chave: string): void
  exclusivo<T>(chave: string, acao: () => Promise<T>): Promise<T>
}
