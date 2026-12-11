import { useId, useRef, useState, type ReactNode } from 'react'
import { Icone } from '../../../../../components/Icone'
import { CardResize } from '../../../../../components/layout/CardResize'

export function DetalhesRegistro({ children }: { children: ReactNode }) {
  const [aberto, definirAberto] = useState(false)
  const id = useId()
  const botao = useRef<HTMLButtonElement>(null)
  return (
    <div
      className="detalhes-registro"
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
        className="botao-mais-detalhes"
        aria-expanded={aberto}
        aria-controls={id}
        onClick={() => definirAberto(!aberto)}
      >
        <Icone nome="info" tamanho={16} />
        {aberto ? 'Menos detalhes' : 'Mais detalhes'}
      </button>
      <CardResize id={id} className="conteudo-detalhes-registro">
        {aberto && <div className="ficha-detalhes-registro">{children}</div>}
      </CardResize>
    </div>
  )
}
