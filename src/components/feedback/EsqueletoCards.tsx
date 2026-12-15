import type { ReactNode } from 'react'
import './EsqueletoCards.css'

type FormatoCards = 'painel' | 'lista' | 'agenda'

export function EsqueletoCards({
  formato = 'painel',
  rotulo = 'Carregando conteúdo',
  visivel = true,
}: {
  formato?: FormatoCards
  rotulo?: string
  visivel?: boolean
}) {
  return (
    <div
      className="t-skel-skeleton esqueleto-cards is-pulsing"
      data-formato={formato}
      role={visivel ? 'status' : undefined}
      aria-label={visivel ? rotulo : undefined}
      aria-hidden={!visivel}
    >
      <div className="esqueleto-cabecalho" aria-hidden="true">
        <span />
        <span />
      </div>
      <div className="esqueleto-grade" aria-hidden="true">
        {[1, 2, 3].map((indice) => (
          <div className="esqueleto-card" key={indice}>
            <span />
            <span />
            <span />
          </div>
        ))}
      </div>
    </div>
  )
}

export function RevelarCards({
  carregando,
  formato,
  rotulo,
  children,
}: {
  carregando: boolean
  formato?: FormatoCards
  rotulo: string
  children: ReactNode
}) {
  return (
    <div className={`t-skel${carregando ? '' : ' is-revealed'}`}>
      <EsqueletoCards formato={formato} rotulo={rotulo} visivel={carregando} />
      <div className="t-skel-content" inert={carregando} aria-busy={carregando}>
        {children}
      </div>
    </div>
  )
}
