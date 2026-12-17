import { AbasDeslizantes } from '../../../../../components/navigation/AbasDeslizantes'
import {
  diaBrasil,
  periodoVisivel,
  moverCalendario,
  type VisualizacaoCalendario,
} from '../../../../equipamentos/api/calendar'
import { animate, stagger } from 'animejs'
import { useRef, useState } from 'react'
import { falhasResolvidasManutencao as falhasResolvidas } from '../../../../../app/composicao/agenda'
import { useAnimacaoGrafico } from '../../../../../components/hooks/useAnimacaoGrafico'
import { AccordionSelect } from '../../../../../components/forms/AccordionSelect'
import { Recolhivel } from '../../../../../components/layout/Recolhivel'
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

export function PainelPareto({ equipamento = '' }: { equipamento?: string }) {
  const [modo, definirModo] = useState<VisualizacaoCalendario>('ano')
  const [referencia, definirReferencia] = useState('2026-01-01')
  const periodo = periodoVisivel(referencia, modo)
  const dataCurta = (dia: string) => dia.split('-').reverse().join('/')
  function mudarPeriodo(dia: string) {
    definirReferencia(dia)
    definirSelecionado(null)
  }
  const [dimensao, definirDimensao] = useState<'causa' | 'equipamento'>('causa')
  const [selecionado, definirSelecionado] = useState<string | null>(null)
  const [problema, definirProblema] = useState('')
  const raiz = useRef<HTMLDivElement>(null)
  const problemas = [...new Set(falhasResolvidas.map((falha) => falha.causa))].sort((a, b) =>
    a.localeCompare(b, 'pt-BR'),
  )
  const amostra = falhasResolvidas.filter(
    (falha) =>
      (!equipamento || falha.equipamento === equipamento) &&
      (!problema || falha.causa === problema) &&
      !!falha.data &&
      falha.data >= periodo.inicio &&
      falha.data <= periodo.fim,
  )
  const grupos = calcularPareto(amostra, dimensao)
  const total = grupos.reduce((soma, grupo) => soma + grupo.quantidade, 0)
  const maximo = Math.max(1, ...grupos.map((grupo) => grupo.quantidade))
  const pontos = grupos
    .map((grupo, indice) => `${((indice + 0.5) / grupos.length) * 100},${100 - grupo.acumulado}`)
    .join(' ')
  const areaAcumulada = `0,100 ${pontos} 100,100`
  useAnimacaoGrafico(
    raiz,
    `${dimensao}:${equipamento}:${problema}:${modo}:${referencia}`,
    (finalizar) => {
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
    },
  )
  const ateOitenta = grupos.findIndex((grupo) => grupo.acumulado >= 80) + 1
  const grupoAtivo = grupos.find((grupo) => grupo.nome === selecionado) ?? grupos[0]
  const indiceAtivo = grupos.findIndex((grupo) => grupo === grupoAtivo)
  const inspecaoVisivel = selecionado === grupoAtivo?.nome && !!grupoAtivo

  function navegarGrupo(indice: number) {
    definirSelecionado(grupos[indice].nome)
    feedbackTatil()
  }

  return (
    <section className="manutencao-secao" aria-labelledby="pareto-titulo">
      <div className="manutencao-secao-cabecalho">
        <div>
          <div className="radar-titulo-detalhes">
            <h2 id="pareto-titulo">Diagrama de Pareto</h2>
            <Recolhivel classe="radar-info" titulo="Sobre o Pareto" nome="Sobre o Pareto">
              <p>Distribuição das falhas por causa ou equipamento no recorte selecionado.</p>
              <p>
                Os 80% são uma referência do princípio de Pareto, não uma média. O percentual
                acumulado soma a participação de cada grupo no total de falhas do recorte.
              </p>
              <p>As datas da amostra são fictícias, de janeiro a junho de 2026.</p>
            </Recolhivel>
          </div>
        </div>
        <div className="manutencao-resumo">
          <strong>{total}</strong>
          <span aria-live="polite">falhas no recorte</span>
        </div>
      </div>
      <div className="manutencao-pareto-card">
        <div className="pareto-toolbar">
          <div className="pareto-calendario" role="group" aria-label="Calendário do Pareto">
            <AbasDeslizantes
              filtro
              rotulo="Período do Pareto"
              valor={modo}
              opcoes={[
                { valor: 'mes', rotulo: 'Mês' },
                { valor: 'semana', rotulo: 'Semana' },
                { valor: 'ano', rotulo: 'Ano' },
              ]}
              aoAlterar={(valor) => {
                if (valor === 'mes' || valor === 'semana' || valor === 'ano') {
                  definirModo(valor)
                  definirSelecionado(null)
                }
              }}
            />
            <div className="pareto-calendario-navegacao">
              <button
                type="button"
                aria-label="Período anterior do Pareto"
                onClick={() => mudarPeriodo(moverCalendario(referencia, modo, -1))}
              >
                ‹
              </button>
              <span aria-live="polite">
                {dataCurta(periodo.inicio)} a {dataCurta(periodo.fim)}
              </span>
              <button
                type="button"
                aria-label="Próximo período do Pareto"
                onClick={() => mudarPeriodo(moverCalendario(referencia, modo, 1))}
              >
                ›
              </button>
              <button type="button" onClick={() => mudarPeriodo(diaBrasil(new Date()))}>
                Hoje
              </button>
            </div>
          </div>
          <div className="manutencao-pareto-topo">
            <div className="pareto-controles">
              <AccordionSelect
                label="Problema"
                emptyLabel="Todos os problemas"
                value={problema}
                options={problemas}
                onChange={(valor) => {
                  definirProblema(valor)
                  definirSelecionado(null)
                  feedbackTatil()
                }}
              />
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
        </div>
        <p className="pareto-amostra">Amostra demonstrativa · datas fictícias de jan–jun 2026</p>
        <div className="pareto-legenda pareto-legenda-superior" aria-label="Séries do Pareto">
          <span>
            <i className="pareto-chave-barra" /> Número de falhas
          </span>
          <span>
            <i className="pareto-chave-linha" /> Total acumulado (%)
          </span>
          <span>
            <i className="pareto-chave-meta" /> Referência de 80%
          </span>
        </div>
        {!grupos.length && (
          <p className="pareto-vazio" role="status">
            Nenhuma falha encontrada para este equipamento e problema.
          </p>
        )}
        <div className="manutencao-grafico-rolagem" hidden={!grupos.length}>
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
                  style={{
                    gridTemplateColumns: `repeat(${Math.max(1, grupos.length)}, minmax(0, 1fr))`,
                  }}
                  role="group"
                  aria-label={`Consultar grupos por ${dimensao}`}
                >
                  {grupos.map((grupo) => (
                    <button
                      className="pareto-coluna"
                      type="button"
                      key={grupo.nome}
                      aria-label={`${grupo.nome}: ${grupo.quantidade} falhas, ${grupo.acumulado}% acumulado`}
                      aria-pressed={grupoAtivo?.nome === grupo.nome}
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
                  {inspecaoVisivel && (
                    <g className="pareto-inspecao">
                      <line
                        x1={((indiceAtivo + 0.5) / grupos.length) * 100}
                        x2={((indiceAtivo + 0.5) / grupos.length) * 100}
                        y1="0"
                        y2="100"
                      />
                      <circle
                        cx={((indiceAtivo + 0.5) / grupos.length) * 100}
                        cy={100 - grupoAtivo.acumulado}
                        r="2"
                      />
                    </g>
                  )}
                </svg>
                {inspecaoVisivel && (
                  <div
                    className="pareto-tooltip"
                    role="tooltip"
                    style={{
                      left: `${Math.max(20, Math.min(80, ((indiceAtivo + 0.5) / grupos.length) * 100))}%`,
                    }}
                  >
                    <strong>{grupoAtivo.nome}</strong>
                    <span>
                      {grupoAtivo.quantidade} {grupoAtivo.quantidade === 1 ? 'falha' : 'falhas'}
                    </span>
                    <span>{grupoAtivo.acumulado}% acumulado</span>
                  </div>
                )}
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
                style={{
                  gridTemplateColumns: `repeat(${Math.max(1, grupos.length)}, minmax(0, 1fr))`,
                }}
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
          <div className="pareto-selecao" role="status">
            <div className="pareto-grupo-navegacao">
              <button
                type="button"
                aria-label="Grupo anterior do Pareto"
                disabled={indiceAtivo <= 0}
                onClick={() => navegarGrupo(indiceAtivo - 1)}
              >
                ‹
              </button>
              <strong>{grupoAtivo.nome}</strong>
              <button
                type="button"
                aria-label="Próximo grupo do Pareto"
                disabled={indiceAtivo >= grupos.length - 1}
                onClick={() => navegarGrupo(indiceAtivo + 1)}
              >
                ›
              </button>
            </div>
            <span>
              {grupoAtivo.quantidade}{' '}
              {grupoAtivo.quantidade === 1 ? 'falha resolvida' : 'falhas resolvidas'} ·{' '}
              {grupoAtivo.acumulado}% acumulado até este grupo na amostra
            </span>
          </div>
        )}
        <div className="pareto-rodape">
          {grupos.length > 0 && (
            <p>
              {ateOitenta} {ateOitenta === 1 ? 'grupo concentra' : 'grupos concentram'} ao menos 80%
              da amostra.
            </p>
          )}
        </div>
        <Recolhivel
          classe="pareto-detalhes"
          titulo="Ver valores do gráfico"
          nome="Ver valores do gráfico"
        >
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
                <tr key={grupo.nome} data-selecionado={grupoAtivo?.nome === grupo.nome}>
                  <th scope="row">{grupo.nome}</th>
                  <td>{grupo.quantidade}</td>
                  <td>{grupo.acumulado}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Recolhivel>
      </div>
    </section>
  )
}
