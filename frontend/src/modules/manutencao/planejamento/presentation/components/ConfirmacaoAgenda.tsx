import { useEffect, useRef, useState } from 'react'
import { SuccessCheck } from '../../../../../components/feedback/SuccessCheck'
import type { AvisoAgenda } from '../feedback'
import '../styles/ConfirmacaoAgenda.css'

export function ConfirmacaoAgenda({
  aviso,
  erro,
  aoDesfazer,
  aoFechar,
}: {
  aviso: AvisoAgenda
  erro?: string
  aoDesfazer: () => boolean
  aoFechar: () => void
}) {
  const [aberto, definirAberto] = useState(false)
  const [fechando, definirFechando] = useState(false)
  const [tentouDesfazer, definirTentouDesfazer] = useState(false)
  const raiz = useRef<HTMLElement>(null)
  const focoAnterior = useRef(
    document.activeElement instanceof HTMLElement ? document.activeElement : null,
  )
  const devolverFoco = useRef(false)
  const fechar = useRef(aoFechar)
  fechar.current = () => {
    if (devolverFoco.current || raiz.current?.contains(document.activeElement)) {
      const destino = focoAnterior.current?.isConnected
        ? focoAnterior.current
        : raiz.current
            ?.closest('.equipe-disponibilidade')
            ?.querySelector<HTMLElement>('.equipe-matriz')
      destino?.focus()
    }
    aoFechar()
  }

  useEffect(() => {
    const quadro = requestAnimationFrame(() => definirAberto(true))
    return () => cancelAnimationFrame(quadro)
  }, [])

  useEffect(() => {
    if (!fechando) return
    const reduzido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const duracao = raiz.current
      ? parseFloat(getComputedStyle(raiz.current).getPropertyValue('--toast-close'))
      : 0
    // Fallback para navegadores que não disparam transitionend após mudar de aba.
    const temporizador = window.setTimeout(
      () => fechar.current(),
      reduzido ? 0 : (duracao || 250) + 50,
    )
    return () => window.clearTimeout(temporizador)
  }, [fechando])

  return (
    <aside
      ref={raiz}
      className={`equipe-feedback t-toast${aberto && !fechando ? ' is-open' : ''}`}
      aria-label="Confirmação da agenda"
      inert={fechando}
      onTransitionEnd={(evento) => {
        if (fechando && evento.target === evento.currentTarget && evento.propertyName === 'opacity')
          fechar.current()
      }}
    >
      <span className="equipe-feedback-icone">
        <SuccessCheck />
      </span>
      <div className="equipe-feedback-conteudo">
        <div role="status">
          <strong>{aviso.titulo}</strong>
          <p>{aviso.detalhe}</p>
        </div>
        {tentouDesfazer && erro && (
          <p className="equipe-feedback-erro" role="alert">
            {erro}
          </p>
        )}
      </div>
      {aviso.desfazer && (
        <button
          className="equipe-feedback-desfazer"
          type="button"
          onClick={() => {
            definirTentouDesfazer(true)
            aoDesfazer()
          }}
        >
          <svg
            className="equipe-undo-icone"
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M9 5 4 10l5 5M4 10h9a6 6 0 0 1 0 12" />
          </svg>
          Desfazer
        </button>
      )}
      <button
        className="equipe-feedback-fechar"
        type="button"
        aria-label="Fechar confirmação"
        autoFocus={aviso.desfeita}
        onClick={() => {
          devolverFoco.current = !!raiz.current?.contains(document.activeElement)
          definirFechando(true)
        }}
      >
        ×
      </button>
    </aside>
  )
}
