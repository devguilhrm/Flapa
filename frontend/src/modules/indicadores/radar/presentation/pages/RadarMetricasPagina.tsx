import { useEffect, useRef, useState } from 'react'
import { consultarConfiabilidade } from '../../../../../app/composicao/indicadores'
import { CabecalhoOperacional } from '../../../../../components/layout/CabecalhoOperacional'
import { PainelConfiabilidade } from '../../../../manutencao/api/presentation/PainelConfiabilidade'
import { PainelPareto } from '../../../../manutencao/api/presentation/PainelPareto'
import '../styles/RadarMetricasPagina.css'

export function RadarMetricasPagina() {
  const [equipamento, definirEquipamento] = useState('')
  const [filtroAberto, definirFiltroAberto] = useState(false)
  const filtro = useRef<HTMLDivElement>(null)
  const gatilho = useRef<HTMLButtonElement>(null)
  const { equipamentos, total } = consultarConfiabilidade(equipamento)

  useEffect(() => {
    if (!filtroAberto) return
    function fecharFora(evento: PointerEvent) {
      if (!filtro.current?.contains(evento.target as Node)) definirFiltroAberto(false)
    }
    function fecharEscape(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
        definirFiltroAberto(false)
        gatilho.current?.focus()
      }
    }
    document.addEventListener('pointerdown', fecharFora)
    document.addEventListener('keydown', fecharEscape)
    return () => {
      document.removeEventListener('pointerdown', fecharFora)
      document.removeEventListener('keydown', fecharEscape)
    }
  }, [filtroAberto])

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
          <div className="radar-filtro" ref={filtro}>
            <button
              ref={gatilho}
              type="button"
              aria-expanded={filtroAberto}
              aria-controls="radar-filtro-painel"
              onClick={() => definirFiltroAberto(!filtroAberto)}
            >
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M3 5h14M5 10h10M8 15h4" />
              </svg>
              <span>
                <strong>Filtrar equipamento</strong>
                <small>{equipamento || 'Toda a amostra'}</small>
              </span>
              <svg className="radar-filtro-seta" viewBox="0 0 20 20" aria-hidden="true">
                <path d="m5 7 5 5 5-5" />
              </svg>
            </button>
            {filtroAberto && (
              <div
                id="radar-filtro-painel"
                className="radar-filtro-painel"
                role="group"
                aria-label="Filtro do radar"
              >
                <label>
                  Equipamento
                  <select
                    value={equipamento}
                    onChange={(evento) => definirEquipamento(evento.target.value)}
                  >
                    <option value="">Toda a amostra</option>
                    {equipamentos.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
                <p>
                  O recorte atualiza o Pareto, os indicadores mensais e R(t) imediatamente.
                </p>
              </div>
            )}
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
            <small>MTBF · maior valor significa maior intervalo médio</small>
          </article>
          <article>
            <span>Tempo médio de reparo</span>
            <strong>{mostrarHoras(total.mttr)}</strong>
            <small>MTTR · menor valor significa reparo mais curto</small>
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
      <PainelPareto equipamento={equipamento} aoSelecionarEquipamento={definirEquipamento} />
      <PainelConfiabilidade
        equipamentoSelecionado={equipamento}
        aoSelecionarEquipamento={definirEquipamento}
      />
    </main>
  )
}
