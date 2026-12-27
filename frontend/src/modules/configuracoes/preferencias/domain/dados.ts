export type PreferenciasAplicacao = {
  avisosNoSistema: boolean
  resumoDeInspecoes: boolean
  salvarRascunhoAutomaticamente: boolean
}

export const preferenciasPadrao: PreferenciasAplicacao = {
  avisosNoSistema: true,
  resumoDeInspecoes: false,
  salvarRascunhoAutomaticamente: true,
}

export type PreferenciasCentrais = {
  version: number
  systemNotices: boolean
  inspectionSummary: boolean
  updatedAt: string | null
}
export const avisosPadrao = { systemNotices: true, inspectionSummary: false }
