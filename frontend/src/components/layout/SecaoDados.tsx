import type { ReactNode } from 'react'

export function SecaoDados({
  titulo,
  descricao,
  acao,
  children,
}: {
  titulo: string
  descricao?: string
  acao?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="secao-dados panel" aria-label={titulo}>
      <header className="secao-dados-cabecalho">
        <div>
          <h2>{titulo}</h2>
          {descricao && <p>{descricao}</p>}
        </div>
        {acao}
      </header>
      {children}
    </section>
  )
}
