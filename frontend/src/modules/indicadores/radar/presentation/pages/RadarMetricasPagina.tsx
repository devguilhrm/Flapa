import { useState } from 'react'
import { consultarConfiabilidade } from '../../../../../app/composicao/indicadores'
import { CabecalhoOperacional } from '../../../../../components/layout/CabecalhoOperacional'
import { PainelConfiabilidade } from '../../../../manutencao/api/presentation/PainelConfiabilidade'
import { PainelPareto } from '../../../../manutencao/api/presentation/PainelPareto'
import { FilterSelect } from '../../../../../components/forms/FilterSelect'
import '../styles/RadarMetricasPagina.css'

export function RadarMetricasPagina() {
  const [equipamento, definirEquipamento] = useState('')
  const { equipamentos, total } = consultarConfiabilidade(equipamento)

  const mostrarHoras = (valor: number | null) =>
    valor === null
      ? 'Indisponível'
      : `${valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} h`
  return (
    <main className="pagina-manutencao pagina-operacional pagina-radar">
      <CabecalhoOperacional
        contexto="GESTÃO / INDICADORES"
        titulo="Radar de métricas"
        descricao="Veja onde as falhas se concentram e como afetam a operação."
        detalhe="Amostra demonstrativa · jan–jun 2026"
      />
      <section className="radar-introducao" aria-label="Recorte e indicadores principais">
        <div className="radar-introducao-topo">
          <div>
            <h2>{equipamento || 'Todos os equipamentos'}</h2>
            <p>Indicadores de janeiro a junho de 2026.</p>
          </div>
          <div className="radar-filtro">
            <FilterSelect
              label="Equipamento"
              value={equipamento}
              options={equipamentos}
              emptyLabel="Todos os equipamentos"
              onChange={definirEquipamento}
            />
          </div>
        </div>
        <div className="radar-resumo" aria-live="polite">
          <article>
            <span>Falhas resolvidas</span>
            <strong>{total.falhasResolvidas}</strong>
            <small>Jan–jun 2026 · {equipamento || 'toda a amostra'}</small>
          </article>
          <article>
            <span>Tempo médio entre falhas</span>
            <strong>{mostrarHoras(total.mtbf)}</strong>
            <small>MTBF</small>
          </article>
          <article>
            <span>Tempo médio de reparo</span>
            <strong>{mostrarHoras(total.mttr)}</strong>
            <small>MTTR</small>
          </article>
          <article>
            <span>Disponibilidade estimada</span>
            <strong>
              {total.disponibilidade === null
                ? 'Indisponível'
                : `${total.disponibilidade.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`}
            </strong>
            <small>Operação e reparo corretivo da amostra</small>
          </article>
        </div>
        <p className="radar-origem">
          Amostra local demonstrativa. Indisponível: sem base suficiente para cálculo.
        </p>
      </section>
      <PainelPareto equipamento={equipamento} />
      <PainelConfiabilidade
        equipamentoSelecionado={equipamento}
        aoSelecionarEquipamento={definirEquipamento}
      />
    </main>
  )
}
