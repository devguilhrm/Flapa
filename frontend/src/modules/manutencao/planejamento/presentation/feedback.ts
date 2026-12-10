export type AlvoAgenda = { id: string; inspecao: boolean }

export type AvisoAgenda = {
  id: number
  titulo: string
  detalhe: string
  desfazer?: () => void
  alvo?: AlvoAgenda
  desfeita?: boolean
}

export type FeedbackAgenda = {
  aviso: AvisoAgenda | null
  erro: string
  confirmar: (titulo: string, desfazer?: () => void, alvo?: AlvoAgenda) => void
  desfazer: () => boolean
  dispensar: () => void
}
