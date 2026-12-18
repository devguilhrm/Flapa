import { Recolhivel } from '../../../../../components/layout/Recolhivel'
import { AccordionSelect } from '../../../../../components/forms/AccordionSelect'
import { Icone } from '../../../../../components/Icone'
import { animate } from 'animejs'
import { memo, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { useAnimacaoGrafico } from '../../../../../components/hooks/useAnimacaoGrafico'
import { estimarConfiabilidade } from '../../domain/estimar-confiabilidade'

const esquerda = 66
const direita = 844
const topo = 30
const base = 328
const altura = base - topo
const largura = 920
const formatoDecimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
const formatoPercentual = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

function percentual(valor: number | null) {
  return valor === null ? 'Indisponível' : `${formatoPercentual.format(valor * 100)}%`
}

function desenharSerie(mtbf: number, horas: number, falha: boolean) {
  return Array.from({ length: 121 }, (_, indice) => {
    const t = (horas * indice) / 120
    const confiabilidade = estimarConfiabilidade(t, mtbf) ?? 0
    const valor = falha ? 1 - confiabilidade : confiabilidade
    return `${esquerda + ((direita - esquerda) * indice) / 120},${base - valor * altura}`
  }).join(' ')
}

// As curvas e a grade independem da hora inspecionada durante o arraste.
const ReliabilityChartBackground = memo(function ReliabilityChartBackground({
  mtbfSeguro,
  horas,
}: {
  mtbfSeguro: number
  horas: number
}) {
  const operacao = desenharSerie(mtbfSeguro, horas, false)
  const falhas = desenharSerie(mtbfSeguro, horas, true)
  return (
    <>
      {' '}
      <defs>
        <linearGradient id="rt-preenchimento" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--rt-verde)" stopOpacity=".26" />
          <stop offset="100%" stopColor="var(--rt-verde)" stopOpacity=".07" />
        </linearGradient>
        <linearGradient id="rt-preenchimento-falha" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--rt-vermelho)" stopOpacity=".15" />
          <stop offset="100%" stopColor="var(--rt-vermelho)" stopOpacity=".25" />
        </linearGradient>
      </defs>
      {[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map((valor) => (
        <g key={valor}>
          <line
            className="rt-grade"
            x1={esquerda}
            x2={direita}
            y1={base - valor * altura}
            y2={base - valor * altura}
          />
          <text x="53" y={base - valor * altura + 4} textAnchor="end">
            {Math.round(valor * 100)}%
          </text>
        </g>
      ))}
      {[0, 0.25, 0.5, 0.75, 1].map((valor) => (
        <g key={valor}>
          <line
            className="rt-grade rt-grade-vertical"
            x1={esquerda + valor * (direita - esquerda)}
            x2={esquerda + valor * (direita - esquerda)}
            y1={topo}
            y2={base}
          />
          <text
            x={esquerda + valor * (direita - esquerda)}
            y="354"
            textAnchor={valor === 0 ? 'start' : valor === 1 ? 'end' : 'middle'}
          >
            {formatoDecimal.format(horas * valor)} h
          </text>
        </g>
      ))}
      <polygon className="rt-area" points={`${esquerda},${base} ${operacao} ${direita},${base}`} />
      <polygon
        className="rt-area-falha"
        points={`${esquerda},${base} ${falhas} ${direita},${base}`}
      />
      <polyline className="rt-curva rt-curva-confiabilidade" points={operacao} />
      <polyline className="rt-curva rt-curva-falha" points={falhas} />
      {Array.from({ length: 13 }, (_, indice) => {
        const t = (horas * indice) / 12
        const chance = estimarConfiabilidade(t, mtbfSeguro) ?? 0
        const px = esquerda + ((direita - esquerda) * indice) / 12
        return (
          <g key={indice} aria-hidden="true">
            <circle
              className="rt-ponto-serie rt-ponto-verde"
              cx={px}
              cy={base - chance * altura}
              r="2.5"
            />
            <circle
              className="rt-ponto-serie rt-ponto-vermelho"
              cx={px}
              cy={base - (1 - chance) * altura}
              r="2.5"
            />
          </g>
        )
      })}
    </>
  )
})

export function CurvaConfiabilidade({
  mtbf,
  equipamento,
  equipamentos,
  selecionarEquipamento,
  mostrarFiltroEquipamento = true,
}: {
  mtbf: number | null
  equipamento: string
  equipamentos: string[]
  selecionarEquipamento: (valor: string) => void
  mostrarFiltroEquipamento?: boolean
}) {
  const raiz = useRef<HTMLDivElement>(null)
  const filtro = useRef<HTMLDivElement>(null)
  const gatilho = useRef<HTMLButtonElement>(null)
  const [filtroAberto, definirFiltroAberto] = useState(false)
  const [entrada, definirEntrada] = useState('24')
  const [fracao, definirFracao] = useState(1)
  const frame = useRef<number | null>(null)
  const proximaFracao = useRef<number | null>(null)
  const ponteiroAtivo = useRef<number | null>(null)
  const limites = useRef<DOMRect | null>(null)
  const horas = Number(entrada)
  const horizonteValido =
    entrada.trim() !== '' && Number.isInteger(horas) && horas >= 1 && horas <= 10000
  const podeCalcular = horizonteValido && mtbf !== null && Number.isFinite(mtbf) && mtbf > 0
  const mtbfSeguro = mtbf ?? 0
  const instante = horizonteValido ? horas * fracao : 0
  const confiabilidade = podeCalcular ? estimarConfiabilidade(instante, mtbfSeguro) : null
  const falha = confiabilidade === null ? null : 1 - confiabilidade
  const riscoUmaHora = podeCalcular ? -Math.expm1(-1 / mtbfSeguro) : null
  const x = esquerda + fracao * (direita - esquerda)
  const yConfiabilidade = confiabilidade === null ? base : base - confiabilidade * altura
  const yFalha = falha === null ? base : base - falha * altura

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

  useAnimacaoGrafico(raiz, 'curva-rt-entrada', (finalizar) => {
    animate('.rt-curva', {
      opacity: [0.55, 1],
      duration: 360,
      ease: 'out(3)',
      onComplete: finalizar,
    })
  })

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
      frame.current = null
      proximaFracao.current = null
      ponteiroAtivo.current = null
      limites.current = null
    },
    [mtbf, entrada],
  )

  function atualizarFracao(valor: number, imediato = false) {
    proximaFracao.current = Math.max(0, Math.min(1, valor))
    if (imediato) {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
      frame.current = null
      definirFracao(proximaFracao.current)
      proximaFracao.current = null
    } else if (frame.current === null) {
      frame.current = requestAnimationFrame(() => {
        frame.current = null
        if (proximaFracao.current !== null) definirFracao(proximaFracao.current)
        proximaFracao.current = null
      })
    }
  }

  function terminarArraste() {
    if (proximaFracao.current !== null) atualizarFracao(proximaFracao.current, true)
    ponteiroAtivo.current = null
    limites.current = null
  }

  function inspecionarPonteiro(clientX: number, elemento: SVGSVGElement, imediato = false) {
    const caixa = limites.current ?? elemento.getBoundingClientRect()
    limites.current = caixa
    if (caixa.width <= 0) return
    const posicao = ((clientX - caixa.left) / caixa.width) * largura
    atualizarFracao((posicao - esquerda) / (direita - esquerda), imediato)
  }

  function soltarPonteiro(evento: ReactPointerEvent<SVGSVGElement>) {
    if (ponteiroAtivo.current !== evento.pointerId) return
    inspecionarPonteiro(evento.clientX, evento.currentTarget, true)
    terminarArraste()
    if (evento.currentTarget.hasPointerCapture?.(evento.pointerId)) {
      evento.currentTarget.releasePointerCapture(evento.pointerId)
    }
  }

  return (
    <section className="confiabilidade-rt" aria-labelledby="confiabilidade-rt-titulo">
      <div className="confiabilidade-rt-cabecalho">
        <div>
          <div className="radar-titulo-detalhes">
            <h4 id="confiabilidade-rt-titulo" className="radar-titulo-icone">
              <Icone nome="grafico" tamanho={22} />
              Confiabilidade R(t)
            </h4>
            <Recolhivel classe="radar-info" titulo="Como ler R(t)" nome="Como ler R(t)">
              <div id="confiabilidade-rt-ajuda" className="rt-explicacao">
                <p>
                  A linha verde mostra a chance de operar sem falha até a hora indicada. A vermelha
                  mostra a chance acumulada de falha no mesmo intervalo. O círculo azul marca a hora
                  consultada. “Risco na próxima hora” considera apenas equipamentos que chegaram
                  funcionando até esse ponto.
                </p>
                <p>
                  O cálculo usa o tempo médio entre falhas (MTBF) de{' '}
                  {mtbf === null
                    ? 'um recorte sem dados suficientes'
                    : `${formatoDecimal.format(mtbf)} h neste recorte`}
                  . Assume risco constante ao longo do tempo. É uma estimativa demonstrativa baseada
                  na amostra, não uma previsão individual nem garantia de operação.
                </p>
                <details>
                  <summary>Ver fórmula utilizada</summary>
                  <p>
                    R(t) = e<sup>−t/MTBF</sup> · F(t) = 1 − R(t).
                  </p>
                </details>
              </div>
            </Recolhivel>
          </div>
        </div>
        <div className="rt-filtro" ref={filtro}>
          {!mostrarFiltroEquipamento && (
            <div className="confiabilidade-filtro-equipamento">
              <AccordionSelect
                label="Equipamento da confiabilidade R(t)"
                searchable
                emptyLabel="Todos os equipamentos"
                value={equipamento}
                options={equipamentos}
                onChange={selecionarEquipamento}
              />
            </div>
          )}
          <button
            ref={gatilho}
            type="button"
            className="rt-filtro-gatilho"
            aria-expanded={filtroAberto}
            aria-controls="rt-filtro-painel"
            onClick={() => definirFiltroAberto(!filtroAberto)}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M3 5h14M5 10h10M8 15h4" />
            </svg>
            <span>
              <strong>Filtrar análise</strong>
              <small>
                {equipamento || 'Toda a amostra'} ·{' '}
                {horizonteValido ? `${formatoDecimal.format(horas)} h` : 'horizonte inválido'}
              </small>
            </span>
            <svg className="rt-filtro-seta" viewBox="0 0 20 20" aria-hidden="true">
              <path d="m5 7 5 5 5-5" />
            </svg>
          </button>
          {filtroAberto && (
            <div
              className="rt-filtro-painel"
              id="rt-filtro-painel"
              role="group"
              aria-label="Filtros da confiabilidade"
            >
              {mostrarFiltroEquipamento && (
                <label>
                  Equipamento
                  <select
                    value={equipamento}
                    onChange={(evento) => selecionarEquipamento(evento.target.value)}
                  >
                    <option value="">Toda a amostra</option>
                    {equipamentos.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <span className="rt-filtro-rotulo">Horizonte de operação</span>
              <div className="rt-filtro-atalhos" role="group" aria-label="Horizontes rápidos">
                {[8, 24, 72, 168].map((valor) => (
                  <button
                    type="button"
                    key={valor}
                    aria-pressed={entrada === String(valor)}
                    onClick={() => {
                      definirEntrada(String(valor))
                      atualizarFracao(1, true)
                    }}
                  >
                    {valor} h
                  </button>
                ))}
              </div>
              <label>
                Personalizado · horas
                <input
                  type="number"
                  min="1"
                  max="10000"
                  step="1"
                  inputMode="numeric"
                  value={entrada}
                  onChange={(evento) => {
                    definirEntrada(evento.target.value)
                    atualizarFracao(1, true)
                  }}
                  aria-invalid={!horizonteValido}
                  aria-describedby="confiabilidade-rt-ajuda"
                  aria-label="Horizonte de operação (horas)"
                />
              </label>
            </div>
          )}
        </div>
      </div>

      <div className="rt-contexto">
        <span>{equipamento || 'Toda a amostra'}</span>
        <span>Horizonte de {horizonteValido ? `${formatoDecimal.format(horas)} horas` : '—'}</span>
      </div>

      <div className="rt-resumos" aria-live="polite">
        <div>
          <span className="radar-indicador-rotulo">
            <Icone nome="checklist" tamanho={18} />
            Chance de operar sem falha
          </span>
          <strong>{percentual(confiabilidade)}</strong>
          <small>Até {formatoDecimal.format(instante)} h · R(t)</small>
        </div>
        <div>
          <span className="radar-indicador-rotulo">
            <Icone nome="aviso" tamanho={18} />
            Chance de falhar até esse ponto
          </span>
          <strong>{percentual(falha)}</strong>
          <small>Probabilidade acumulada · F(t)</small>
        </div>
        <div>
          <span className="radar-indicador-rotulo">
            <Icone nome="relogio" tamanho={18} />
            Risco na próxima hora
          </span>
          <strong>{percentual(riscoUmaHora)}</strong>
          <small>Se ainda estiver funcionando</small>
        </div>
      </div>

      <div className="rt-legenda" aria-label="Séries do gráfico">
        <span className="rt-legenda-confiabilidade">Confiabilidade R(t)</span>
        <span className="rt-legenda-falha">Falha acumulada F(t)</span>
        <span className="rt-legenda-risco">Ponto consultado no gráfico</span>
      </div>

      <div className="rt-grafico" ref={raiz}>
        {podeCalcular ? (
          <>
            <div className="rt-valor-flutuante" aria-live="polite">
              <span>Falha acumulada até {formatoDecimal.format(instante)} h</span>
              <strong>{percentual(falha)}</strong>
            </div>
            <svg
              viewBox="0 0 920 390"
              role="img"
              aria-label={`Confiabilidade de 100% a ${percentual(estimarConfiabilidade(horas, mtbfSeguro))} entre zero e ${horas} horas; falha acumulada complementar; risco condicional por hora ${percentual(riscoUmaHora)}`}
              onPointerMove={(evento) => {
                if (evento.pointerType === 'mouse' || ponteiroAtivo.current === evento.pointerId)
                  inspecionarPonteiro(evento.clientX, evento.currentTarget)
              }}
              onPointerEnter={(evento) => {
                limites.current = evento.currentTarget.getBoundingClientRect()
              }}
              onPointerLeave={() => {
                if (ponteiroAtivo.current === null) limites.current = null
              }}
              onPointerDown={(evento) => {
                if (evento.button !== 0 || evento.isPrimary === false) return
                ponteiroAtivo.current = evento.pointerId
                limites.current = evento.currentTarget.getBoundingClientRect()
                evento.currentTarget.setPointerCapture?.(evento.pointerId)
                inspecionarPonteiro(evento.clientX, evento.currentTarget)
              }}
              onPointerUp={soltarPonteiro}
              onPointerCancel={terminarArraste}
              onLostPointerCapture={terminarArraste}
            >
              <ReliabilityChartBackground mtbfSeguro={mtbfSeguro} horas={horas} />
              <line className="rt-guia" x1={x} x2={x} y1={topo} y2={base} />
              <circle
                className="rt-marcador rt-marcador-confiabilidade"
                cx={x}
                cy={yConfiabilidade}
                r="6"
              />
              <circle className="rt-destaque-ponto" cx={x} cy={yFalha} r="13" />
              <circle className="rt-marcador rt-marcador-falha" cx={x} cy={yFalha} r="6" />
              <text x="455" y="382" textAnchor="middle">
                Horas de operação após o início do horizonte
              </text>
            </svg>
          </>
        ) : (
          <p role="status" className="confiabilidade-vazio">
            {horizonteValido
              ? 'MTBF indisponível para este recorte.'
              : 'Informe um horizonte inteiro entre 1 e 10.000 horas.'}
          </p>
        )}
      </div>
      <p className="rt-aviso-rolagem">Deslize o gráfico para consultar todo o horizonte.</p>

      <label className="rt-regua">
        Inspecionar hora: <strong>{formatoDecimal.format(instante)} h</strong>
        <input
          type="range"
          min="0"
          max="1000"
          value={Math.round(fracao * 1000)}
          onPointerDown={(evento) => {
            ponteiroAtivo.current = evento.pointerId
          }}
          onPointerUp={terminarArraste}
          onPointerCancel={terminarArraste}
          onLostPointerCapture={terminarArraste}
          onBlur={terminarArraste}
          onChange={(evento) =>
            atualizarFracao(Number(evento.target.value) / 1000, ponteiroAtivo.current === null)
          }
          disabled={!podeCalcular}
          aria-label="Inspecionar hora do horizonte"
          aria-valuetext={`${formatoDecimal.format(instante)} horas`}
        />
      </label>
      {podeCalcular && (
        <details className="rt-detalhes">
          <summary>Consultar valores do horizonte</summary>
          <div>
            <table>
              <thead>
                <tr>
                  <th scope="col">Hora</th>
                  <th scope="col">Sem falha R(t)</th>
                  <th scope="col">Falha F(t)</th>
                  <th scope="col">Risco condicional / 1 h</th>
                </tr>
              </thead>
              <tbody>
                {[0, 0.25, 0.5, 0.75, 1].map((parte) => {
                  const t = horas * parte
                  const r = estimarConfiabilidade(t, mtbfSeguro) ?? 0
                  return (
                    <tr key={parte}>
                      <th scope="row">{formatoDecimal.format(t)} h</th>
                      <td>{percentual(r)}</td>
                      <td>{percentual(1 - r)}</td>
                      <td>{percentual(riscoUmaHora)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </section>
  )
}
