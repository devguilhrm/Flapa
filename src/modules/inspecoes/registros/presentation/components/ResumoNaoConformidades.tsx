import { Icone } from '../../../../../components/Icone'

export function ResumoNaoConformidades({
  total,
  abertas,
  criticas,
}: {
  total: number
  abertas: number
  criticas: number
}) {
  return (
    <div className="resumo-nao-conformidades" aria-label="Resumo de não conformidades">
      <article className="cartao-resumo-inspecao">
        <span>
          <Icone nome="inspecoes" tamanho={18} />
          Registros
        </span>
        <strong>{total}</strong>
      </article>
      <article className="cartao-resumo-inspecao" data-situacao="EM_ANDAMENTO">
        <span>
          <Icone nome="relogio" tamanho={18} />
          Em aberto
        </span>
        <strong>{abertas}</strong>
      </article>
      <article className="cartao-resumo-inspecao" data-situacao="AGUARDANDO_VALIDACAO">
        <span>
          <Icone nome="aviso" tamanho={18} />
          Críticas abertas
        </span>
        <strong>{criticas}</strong>
      </article>
    </div>
  )
}
