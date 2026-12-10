import type { ReactNode } from 'react'
import './CabecalhoOperacional.css'

type Propriedades = {
  contexto: string
  titulo: string
  descricao: ReactNode
  acao?: ReactNode
  detalhe?: ReactNode
  className?: string
}

export function CabecalhoOperacional({
  contexto,
  titulo,
  descricao,
  acao,
  detalhe,
  className = '',
}: Propriedades) {
  return (
    <header
      className={['page-heading', 'cabecalho-operacional', className].filter(Boolean).join(' ')}
    >
      <div className="cabecalho-operacional-conteudo">
        <p className="eyebrow">{contexto}</p>
        <h1>{titulo}</h1>
        <p className="subtitle">{descricao}</p>
      </div>
      {(acao || detalhe) && (
        <div className="cabecalho-operacional-lateral">
          {detalhe && <p className="cabecalho-operacional-detalhe">{detalhe}</p>}
          {acao}
        </div>
      )}
    </header>
  )
}
