import { animate, stagger } from 'animejs'
import { useRef, useState } from 'react'
import { falhasResolvidasManutencao as falhasResolvidas } from '../../../../../app/composicao/agenda'
import { useAnimacaoGrafico } from '../../../../../components/hooks/useAnimacaoGrafico'
import { calcularPareto } from '../../domain/regras'
import '../styles/PainelPareto.css'

function feedbackTatil() {
  if (
    window.matchMedia?.('(pointer: coarse)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    navigator.vibrate?.(8)
  }
}

export function PainelPareto({
  equipamento = '',
  aoSelecionarEquipamento,
}: {
  equipamento?: string
  aoSelecionarEquipamento: (equipamento: string) => void
}) {
  const [dimensao, definirDimensao] = useState<'causa' | 'equipamento'>('causa')
  const [selecionado, definirSelecionado] = useState<string | null>(null)
  const raiz = useRef<HTMLDivElement>(null)
  const equipamentos = [...new Set(falhasResolvidas.map((falha) => falha.equipamento))].sort(
    (a, b) => a.localeCompare(b, 'pt-BR'),
  )
  const amostra = equipamento
    ? falhasResolvidas.filter((falha) => falha.equipamento === equipamento)
    : falhasResolvidas
  const grupos = calcularPareto(amostra, dimensao)
  const total = grupos.reduce((soma, grupo) => soma + grupo.quantidade, 0)
  const maximo = Math.max(1, ...grupos.map((grupo) => grupo.quantidade))
  const pontos = grupos
    .map((grupo, indice) => `${((indice + 0.5) / grupos.length) * 100},${100 - grupo.acumulado}`)
    .join(' ')
  const areaAcumulada = `0,100 ${pontos} 100,100`
  useAnimacaoGrafico(raiz, `${dimensao}:${equipamento}`, (finalizar) => {
    if (!grupos.length) {
      finalizar()
      return
    }
    animate('.pareto-barra-preenchimento', {
      scaleY: [0, 1],
      duration: 500,
      delay: stagger(55),
      ease: 'out(3)',
      onComplete: finalizar,
    })
    animate('.pareto-linha', { opacity: [0, 1], duration: 450, delay: 420, ease: 'out(2)' })
  })
  const ateOitenta = grupos.findIndex((grupo) => grupo.acumulado >= 80) + 1
  const grupoAtivo = grupos.find((grupo) => grupo.nome === selecionado)

  return (
    <section className="manutencao-secao" aria-labelledby="pareto-titulo">
      <div className="manutencao-secao-cabecalho">
        <div>
          <span className="manutencao-sobrelinha">ANÁLISE / FALHAS</span>
          <h2 id="pareto-titulo">Diagrama de Pareto</h2>
          <p>
            Veja quais causas e equipamentos concentram a amostra de falhas resolvidas de jan–jun de
            2026.
          </p>
        </div>
        <div className="manutencao-resumo">
          <strong>{total}</strong>
          <span aria-live="polite">falhas · {equipamento || 'Toda a frota'}</span>
          <strong>
            {ateOitenta} de {grupos.length}
          </strong>
          <span>grupos até atingir 80%</span>
        </div>
      </div>
      <div className="manutencao-pareto-card">
        <div className="manutencao-pareto-topo">
          <div>
            <h3>Concentração de falhas</h3>
            <p>
              Contagem por {dimensao === 'causa' ? 'causa' : 'equipamento'} e percentual acumulado
            </p>
          </div>
          <div className="pareto-controles">
            <label className="pareto-filtro">
              Equipamento ou frota
              <select
                value={equipamento}
                onChange={(evento) => {
                  aoSelecionarEquipamento(evento.target.value)
                  definirSelecionado(null)
                  feedbackTatil()
                }}
              >
                <option value="">Toda a frota</option>
                {equipamentos.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <div className="manutencao-segmentado" role="group" aria-label="Agrupar falhas por">
              <button
                type="button"
                aria-pressed={dimensao === 'causa'}
                onClick={() => {
                  definirDimensao('causa')
                  definirSelecionado(null)
                  feedbackTatil()
                }}
              >
                Causa
              </button>
              <button
                type="button"
                aria-pressed={dimensao === 'equipamento'}
                onClick={() => {
                  definirDimensao('equipamento')
                  definirSelecionado(null)
                  feedbackTatil()
                }}
              >
                Equipamento
              </button>
            </div>
          </div>
        </div>
        <div className="pareto-legenda pareto-legenda-superior" aria-label="Séries do Pareto">
          <span>
            <i className="pareto-chave-barra" /> Número de falhas
          </span>
          <span>
            <i className="pareto-chave-linha" /> Total acumulado (%)
          </span>
        </div>
        <div className="manutencao-grafico-rolagem">
          <div className="pareto-plot-com-eixos">
            <div className="pareto-eixo pareto-eixo-esquerdo" aria-hidden="true">
              {[1, 0.75, 0.5, 0.25, 0].map((parte) => (
                <span key={parte}>
                  {(maximo * parte).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}
                </span>
              ))}
            </div>
            <div className="pareto-plot-centro">
              <div
                className="manutencao-grafico"
                ref={raiz}
                aria-label={`Pareto por ${dimensao}: ${grupos.map((grupo) => `${grupo.nome}, ${grupo.quantidade} falhas, ${grupo.acumulado}% acumulado`).join('; ')}`}
              >
                <div className="pareto-linha-oitenta" aria-hidden="true">
                  <span>80%</span>
                </div>
                <div
                  className="pareto-colunas"
                  style={{ gridTemplateColumns: `repeat(${grupos.length}, minmax(0, 1fr))` }}
                  role="group"
                  aria-label={`Consultar grupos por ${dimensao}`}
                >
                  {grupos.map((grupo) => (
                    <button
                      className="pareto-coluna"
                      type="button"
                      key={grupo.nome}
                      aria-label={`${grupo.nome}: ${grupo.quantidade} falhas, ${grupo.acumulado}% acumulado`}
                      aria-pressed={selecionado === grupo.nome}
                      onClick={() => {
                        definirSelecionado(grupo.nome)
                        feedbackTatil()
                      }}
                    >
                      <span
                        className="pareto-barra-preenchimento"
                        style={{ height: `${(grupo.quantidade / maximo) * 100}%` }}
                      >
                        <strong>{grupo.quantidade}</strong>
                      </span>
                    </button>
                  ))}
                </div>
                <svg
                  className="pareto-linha"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <polygon className="pareto-area" points={areaAcumulada} />
                  <polyline points={pontos} />
                  {grupos.map((grupo, indice) => (
                    <circle
                      key={grupo.nome}
                      cx={((indice + 0.5) / grupos.length) * 100}
                      cy={100 - grupo.acumulado}
                      r="1.1"
                    />
                  ))}
                </svg>
                <div className="pareto-acumulado-rotulos" aria-hidden="true">
                  {grupos.map((grupo, indice) => (
                    <span
                      key={grupo.nome}
                      style={{
                        left: `${((indice + 0.5) / grupos.length) * 100}%`,
                        bottom: `${grupo.acumulado}%`,
                      }}
                    >
                      {grupo.acumulado}
                    </span>
                  ))}
                </div>
              </div>
              <div
                className="pareto-rotulos"
                style={{ gridTemplateColumns: `repeat(${grupos.length}, minmax(0, 1fr))` }}
              >
                {grupos.map((grupo) => (
                  <span key={grupo.nome}>{grupo.nome}</span>
                ))}
              </div>
            </div>
            <div className="pareto-eixo pareto-eixo-direito" aria-hidden="true">
              {[100, 75, 50, 25, 0].map((valor) => (
                <span key={valor}>{valor}</span>
              ))}
            </div>
          </div>
        </div>
        {grupoAtivo && (
          <p className="pareto-selecao" role="status">
            <strong>{grupoAtivo.nome}</strong>
            <span>
              {grupoAtivo.quantidade}{' '}
              {grupoAtivo.quantidade === 1 ? 'falha resolvida' : 'falhas resolvidas'} ·{' '}
              {grupoAtivo.acumulado}% acumulado até este grupo na amostra
            </span>
          </p>
        )}
        <div className="pareto-rodape">
          <div className="pareto-legenda">
            <span>
              <i className="pareto-chave-barra" /> Falhas
            </span>
            <span>
              <i className="pareto-chave-linha" /> Acumulado
            </span>
            <span>
              <i className="pareto-chave-meta" /> Referência de 80%
            </span>
          </div>
          <p>
            {ateOitenta} {ateOitenta === 1 ? 'grupo concentra' : 'grupos concentram'} ao menos 80%
            da amostra.
          </p>
        </div>
        <details className="pareto-detalhes">
          <summary>Ver valores do gráfico</summary>
          <table>
            <thead>
              <tr>
                <th scope="col">{dimensao === 'causa' ? 'Causa' : 'Equipamento'}</th>
                <th scope="col">Falhas</th>
                <th scope="col">Acumulado</th>
              </tr>
            </thead>
            <tbody>
              {grupos.map((grupo) => (
                <tr key={grupo.nome} data-selecionado={selecionado === grupo.nome}>
                  <th scope="row">{grupo.nome}</th>
                  <td>{grupo.quantidade}</td>
                  <td>{grupo.acumulado}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </div>
    </section>
  )
}
