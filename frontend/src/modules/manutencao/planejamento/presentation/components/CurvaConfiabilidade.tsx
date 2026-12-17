import { Recolhivel } from '../../../../../components/layout/Recolhivel'
import { animate } from 'animejs'
import { useEffect, useRef, useState } from 'react'
import { useAnimacaoGrafico } from '../../../../../components/hooks/useAnimacaoGrafico'
import { estimarConfiabilidade } from '../../domain/estimar-confiabilidade'

const esquerda = 66
const direita = 844
const topo = 30
const base = 328
const altura = base - topo
const largura = 920

function percentual(valor: number | null) {
  return valor === null
    ? 'Indisponível'
    : `${(valor * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`
}

function desenharSerie(mtbf: number, horas: number, falha: boolean) {
  return Array.from({ length: 121 }, (_, indice) => {
    const t = (horas * indice) / 120
    const confiabilidade = estimarConfiabilidade(t, mtbf) ?? 0
    const valor = falha ? 1 - confiabilidade : confiabilidade
    return `${esquerda + ((direita - esquerda) * indice) / 120},${base - valor * altura}`
  }).join(' ')
}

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

  function inspecionarPonteiro(clientX: number, elemento: SVGSVGElement) {
    const caixa = elemento.getBoundingClientRect()
    if (caixa.width <= 0) return
    const posicao = ((clientX - caixa.left) / caixa.width) * largura
    definirFracao(Math.max(0, Math.min(1, (posicao - esquerda) / (direita - esquerda))))
  }

  return (
    <section className="confiabilidade-rt" aria-labelledby="confiabilidade-rt-titulo">
      <div className="confiabilidade-rt-cabecalho">
        <div>
          <span className="rt-sobrelinha">PROBABILIDADE DE OPERAÇÃO</span>
          <div className="radar-titulo-detalhes">
            <h4 id="confiabilidade-rt-titulo">Confiabilidade R(t)</h4>
            <Recolhivel classe="radar-info" titulo="Como ler R(t)" nome="Como ler R(t)">
              <div id="confiabilidade-rt-ajuda" className="rt-explicacao">
                <strong>Como ler esta estimativa</strong>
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
                    : `${mtbf.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} h neste recorte`}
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
          <p>Qual é a chance de um equipamento funcionar sem falha durante o período escolhido?</p>
        </div>
        <div className="rt-filtro" ref={filtro}>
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
                {horizonteValido ? `${horas.toLocaleString('pt-BR')} h` : 'horizonte inválido'}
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
                      definirFracao(1)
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
                    definirFracao(1)
                  }}
                  aria-invalid={!horizonteValido}
                  aria-describedby="confiabilidade-rt-ajuda"
                  aria-label="Horizonte de operação (horas)"
                />
              </label>
              <p>O gráfico e os indicadores mudam assim que você altera um filtro.</p>
            </div>
          )}
        </div>
      </div>

      <div className="rt-contexto">
        <span>{equipamento || 'Toda a amostra'}</span>
        <span>Horizonte de {horizonteValido ? `${horas.toLocaleString('pt-BR')} horas` : '—'}</span>
        <span>Modelo baseado no histórico da amostra</span>
      </div>

      <div className="rt-resumos" aria-live="polite">
        <div>
          <span>Chance de operar sem falha</span>
          <strong>{percentual(confiabilidade)}</strong>
          <small>
            Até {instante.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} h · R(t)
          </small>
        </div>
        <div>
          <span>Chance de falhar até esse ponto</span>
          <strong>{percentual(falha)}</strong>
          <small>Probabilidade acumulada · F(t)</small>
        </div>
        <div>
          <span>Risco na próxima hora</span>
          <strong>{percentual(riscoUmaHora)}</strong>
          <small>Se ainda estiver funcionando</small>
        </div>
      </div>

      {podeCalcular && (
        <p className="rt-leitura" aria-live="polite">
          Em <strong>{instante.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} horas</strong>
          , a estimativa para <strong>{equipamento || 'um equipamento da amostra'}</strong> é de{' '}
          <strong>{percentual(confiabilidade)} de chance de continuar sem falha</strong>. A chance
          de já ter ocorrido uma falha nesse intervalo é de <strong>{percentual(falha)}</strong>.
        </p>
      )}

      <div className="rt-legenda" aria-label="Séries do gráfico">
        <span className="rt-legenda-confiabilidade">Confiabilidade R(t)</span>
        <span className="rt-legenda-falha">Falha acumulada F(t)</span>
        <span className="rt-legenda-risco">Ponto consultado no gráfico</span>
      </div>

      <div className="rt-grafico" ref={raiz}>
        {podeCalcular ? (
          <>
            <div className="rt-valor-flutuante" aria-live="polite">
              <span>
                Falha acumulada até {instante.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}{' '}
                h
              </span>
              <strong>{percentual(falha)}</strong>
            </div>
            <svg
              viewBox="0 0 920 390"
              role="img"
              aria-label={`Confiabilidade de 100% a ${percentual(estimarConfiabilidade(horas, mtbfSeguro))} entre zero e ${horas} horas; falha acumulada complementar; risco condicional por hora ${percentual(riscoUmaHora)}`}
              onPointerMove={(evento) => {
                if (evento.pointerType === 'mouse')
                  inspecionarPonteiro(evento.clientX, evento.currentTarget)
              }}
              onPointerDown={(evento) => inspecionarPonteiro(evento.clientX, evento.currentTarget)}
            >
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
                    {(horas * valor).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} h
                  </text>
                </g>
              ))}
              <polygon
                className="rt-area"
                points={`${esquerda},${base} ${desenharSerie(mtbfSeguro, horas, false)} ${direita},${base}`}
              />
              <polygon
                className="rt-area-falha"
                points={`${esquerda},${base} ${desenharSerie(mtbfSeguro, horas, true)} ${direita},${base}`}
              />
              <polyline
                className="rt-curva rt-curva-confiabilidade"
                points={desenharSerie(mtbfSeguro, horas, false)}
              />
              <polyline
                className="rt-curva rt-curva-falha"
                points={desenharSerie(mtbfSeguro, horas, true)}
              />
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
        Inspecionar hora:{' '}
        <strong>{instante.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} h</strong>
        <input
          type="range"
          min="0"
          max="1000"
          value={Math.round(fracao * 1000)}
          onChange={(evento) => definirFracao(Number(evento.target.value) / 1000)}
          disabled={!podeCalcular}
          aria-label="Inspecionar hora do horizonte"
          aria-valuetext={`${instante.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} horas`}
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
                      <th scope="row">
                        {t.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} h
                      </th>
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
