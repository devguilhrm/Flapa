import { useState } from 'react'
import { Icone } from '../../../../../components/Icone'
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
      <p className="radar-origem" role="note">
        Dados demonstrativos · janeiro a junho de 2026. Integração central do Radar pendente.
      </p>
      <section className="radar-introducao" aria-label="Recorte e indicadores principais">
        <div className="radar-introducao-topo">
          <div>
            <div className="radar-titulo-detalhes">
              <h2 className="radar-titulo-icone">
                <Icone nome="equipamentos" tamanho={22} />
                {equipamento || 'Todos os equipamentos'}
              </h2>
            </div>
          </div>
        </div>
        <div className="radar-resumo" aria-live="polite">
          <article>
            <span className="radar-indicador-rotulo">
              <Icone nome="checklist" tamanho={18} />
              Falhas resolvidas
            </span>
            <strong>{total.falhasResolvidas}</strong>
            <small>Jan–jun 2026 · {equipamento || 'toda a amostra'}</small>
          </article>
          <article>
            <span className="radar-indicador-rotulo">
              <Icone nome="relogio" tamanho={18} />
              Tempo médio entre falhas
            </span>
            <strong>{mostrarHoras(total.mtbf)}</strong>
            <small>MTBF</small>
          </article>
          <article>
            <span className="radar-indicador-rotulo">
              <Icone nome="configuracoes" tamanho={18} />
              Tempo médio de reparo
            </span>
            <strong>{mostrarHoras(total.mttr)}</strong>
            <small>MTTR</small>
          </article>
          <article>
            <span className="radar-indicador-rotulo">
              <Icone nome="manutencao" tamanho={18} />
              Disponibilidade estimada
            </span>
            <strong>
              {total.disponibilidade === null
                ? 'Indisponível'
                : `${total.disponibilidade.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`}
            </strong>
          </article>
        </div>
      </section>
      <PainelPareto
        equipamento={equipamento}
        filtroEquipamento={
          <div className="radar-filtro">
            <span className="radar-filtro-rotulo">Equipamento</span>
            <AccordionSelect
              label="Equipamento"
              searchable
              value={equipamento}
              options={equipamentos}
              emptyLabel="Todos os equipamentos"
              onChange={definirEquipamento}
            />
          </div>
        }
      />
      <PainelConfiabilidade
        equipamentoSelecionado={equipamento}
        aoSelecionarEquipamento={definirEquipamento}
      />
    </main>
  )
}
