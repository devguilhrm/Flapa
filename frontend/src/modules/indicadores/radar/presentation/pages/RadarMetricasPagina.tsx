import { useState } from 'react'
import { Recolhivel } from '../../../../../components/layout/Recolhivel'
import { consultarConfiabilidade } from '../../../../../app/composicao/indicadores'
import { PainelConfiabilidade } from '../../../../manutencao/api/presentation/PainelConfiabilidade'
import { PainelPareto } from '../../../../manutencao/api/presentation/PainelPareto'
import { AccordionSelect } from '../../../../../components/forms/AccordionSelect'
import '../styles/RadarMetricasPagina.css'

export function RadarMetricasPagina() {
  const [equipamento, definirEquipamento] = useState('')
  const { equipamentos, total } = consultarConfiabilidade(equipamento)

  const mostrarHoras = (valor: number | null) =>
    valor === null
      ? 'Indisponível'
      : `${valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} h`
  return (
    <main
      className="pagina-manutencao pagina-operacional pagina-radar"
      onPointerDownCapture={(evento) => {
        evento.currentTarget.dataset.inputMode = 'pointer'
      }}
      onKeyDownCapture={(evento) => {
        evento.currentTarget.dataset.inputMode = 'keyboard'
      }}
    >
      <section className="radar-introducao" aria-label="Recorte e indicadores principais">
        <div className="radar-introducao-topo">
          <div>
            <div className="radar-titulo-detalhes">
              <h2>{equipamento || 'Todos os equipamentos'}</h2>
              <Recolhivel
                classe="radar-info"
                titulo="Sobre os indicadores"
                nome="Sobre os indicadores"
              >
                <p>Amostra local demonstrativa. Indisponível: sem base suficiente para cálculo.</p>
                <p>A disponibilidade considera operação e reparo corretivo da amostra.</p>
              </Recolhivel>
            </div>
            <p>Indicadores de janeiro a junho de 2026.</p>
          </div>
          <div className="radar-filtro">
            <span className="radar-filtro-rotulo">Equipamento</span>
            <AccordionSelect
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
          </article>
        </div>
      </section>
      <PainelPareto equipamento={equipamento} />
      <PainelConfiabilidade
        equipamentoSelecionado={equipamento}
        aoSelecionarEquipamento={definirEquipamento}
      />
    </main>
  )
}
