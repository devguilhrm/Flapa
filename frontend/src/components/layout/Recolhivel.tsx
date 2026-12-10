import { useId, useRef, useState, type ReactNode } from 'react'
import './Recolhivel.css'

/** Transitions.dev Accordion expand, com suporte a painéis aninhados. */
export function Recolhivel({
  titulo,
  nome,
  children,
  classe = '',
}: {
  titulo: ReactNode
  nome: string
  children: ReactNode
  classe?: string
}) {
  const [aberto, definirAberto] = useState(false)
  const id = useId()
  const botao = useRef<HTMLButtonElement>(null)
  return (
    <div
      className={`t-acc ${classe}`}
      data-open={String(aberto)}
      onKeyDown={(evento) => {
        if (evento.key === 'Escape' && aberto) {
          evento.stopPropagation()
          definirAberto(false)
          botao.current?.focus()
        }
      }}
    >
      <button
        ref={botao}
        type="button"
        className="t-acc-head"
        aria-label={nome}
        aria-expanded={aberto}
        aria-controls={id}
        onClick={() => definirAberto(!aberto)}
      >
        <span className="t-acc-title">{titulo}</span>
        <span className="t-acc-chevron" aria-hidden="true">
          <svg
            width="18"
            height="18"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M4 6.5L8 10.5L12 6.5" />
          </svg>
        </span>
      </button>
      <div className="t-acc-panel" id={id} inert={!aberto} aria-hidden={!aberto}>
        <div className="t-acc-panel-inner">
          <div className="t-acc-content">{children}</div>
        </div>
      </div>
    </div>
  )
}
