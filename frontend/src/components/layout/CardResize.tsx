import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

/** Transitions.dev Card resize: medida natural do conteúdo para altura animável. */
export function CardResize({
  children,
  className = '',
  id,
}: {
  children: ReactNode
  className?: string
  id?: string
}) {
  const conteudo = useRef<HTMLDivElement>(null)
  const [altura, definirAltura] = useState<number>()
  useLayoutEffect(() => {
    const elemento = conteudo.current
    if (!elemento || typeof ResizeObserver === 'undefined') return
    const medir = () => definirAltura(elemento.getBoundingClientRect().height)
    medir()
    const observador = new ResizeObserver(medir)
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [])
  return (
    <div id={id} className={`t-resize ${className}`} style={{ height: altura }}>
      <div className="t-resize-content" ref={conteudo}>
        {children}
      </div>
    </div>
  )
}
