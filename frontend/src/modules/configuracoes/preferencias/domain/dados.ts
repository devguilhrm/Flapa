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
