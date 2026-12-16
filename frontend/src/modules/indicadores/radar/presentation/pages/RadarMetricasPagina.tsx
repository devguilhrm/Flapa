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
            <span className="radar-sobrelinha">PANORAMA DA AMOSTRA</span>
            <h2>{equipamento || 'Todos os equipamentos'}</h2>
            <p>
              Falhas resolvidas e horas de operação registradas na amostra local. Os valores mudam
              ao selecionar um equipamento.
            </p>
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
            <small>MTBF · intervalo entre falhas</small>
          </article>
          <article>
            <span>Tempo médio de reparo</span>
            <strong>{mostrarHoras(total.mttr)}</strong>
            <small>MTTR · duração do reparo</small>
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
          Dados demonstrativos locais. Zero falhas significa nenhum evento resolvido no recorte;
          “Indisponível” significa que não há base suficiente para calcular a métrica.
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
