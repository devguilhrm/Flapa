export type AberturaAvulsa = {
  id: string
  revisaoId: string
  equipamentoId: string
  checklistVersionId: string
}
export type ReciboAberturaAvulsa = { ordemId: string; revisaoId: string }
export type IniciarInspecaoAvulsa = (comando: AberturaAvulsa) => Promise<ReciboAberturaAvulsa>
