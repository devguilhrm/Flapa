export type AberturaAvulsa = {
  id: string
  revisaoId: string
  equipamentoId: string
  checklistVersionId: string
}
export type ReciboAberturaAvulsa = { ordemId: string; revisaoId: string }
export type IniciarInspecaoAvulsa = (comando: AberturaAvulsa) => Promise<ReciboAberturaAvulsa>
export type AberturaPendente = { comando: AberturaAvulsa; rejeitada: boolean }
export type RepositorioAberturaPendente = {
  ler(chave: string): AberturaPendente | null
  guardar(chave: string, registro: AberturaPendente): void
  remover(chave: string): void
  exclusivo<T>(chave: string, executar: () => Promise<T>): Promise<T>
}
