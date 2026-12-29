import { animate, stagger, svg } from 'animejs'
import { useLayoutEffect, useRef, useState } from 'react'
import { useAnimacaoGrafico } from '../../../../../components/hooks/useAnimacaoGrafico'
import type { MetricaConfiabilidade, SerieConfiabilidade } from '../../domain/dados'
import { indicadores, mostrarMetrica, mostrarPeriodo } from '../indicadores'

const largura = 920
const esquerda = 68
const direita = 866
const topo = 62
const base = 276
const altura = base - topo

type Ponto = { x: number; y: number; valor: number }
type Linha = {
  chave: MetricaConfiabilidade
  nome: string
  minimo: number
  maximo: number
  pontos: (Ponto | null)[]
  caminho: string
  area: string
}
type Ativo = { chave: MetricaConfiabilidade; indice: number; origem: 'ponteiro' | 'foco' | 'toque' }

function faixaDaMetrica(chave: MetricaConfiabilidade, valores: number[]) {
  if (!valores.length) return { minimo: 0, maximo: 1 }
  if (chave === 'disponibilidade') {
    const minimo = Math.max(0, Math.floor(Math.min(...valores) / 5) * 5 - 5)
    const maximo = Math.min(100, Math.max(minimo + 5, Math.ceil(Math.max(...valores) / 5) * 5))
    return { minimo, maximo }
  }
  const passo = chave === 'mtbf' ? 25 : 1
  return {
    minimo: 0,
    maximo: Math.max(passo, Math.ceil((Math.max(...valores) * 1.12) / passo) * passo),
  }
}

function caminhoSuave(pontos: (Ponto | null)[]) {
  const partes: string[] = []
  let anterior: Ponto | null = null
  for (const ponto of pontos) {
    if (!ponto) {
      anterior = null
      continue
    }
    if (!anterior) partes.push(`M ${ponto.x} ${ponto.y}`)
    else {
      const meio = (anterior.x + ponto.x) / 2
      partes.push(`C ${meio} ${anterior.y}, ${meio} ${ponto.y}, ${ponto.x} ${ponto.y}`)
    }
    anterior = ponto
  }
  return partes.join(' ')
}

function montarLinhas(serie: SerieConfiabilidade[]): Linha[] {
  const x = (indice: number) =>
    esquerda + (indice * (direita - esquerda)) / Math.max(1, serie.length - 1)
  return indicadores.map((indicador) => {
    const valores = serie.map((item) => item[indicador.chave])
    const { minimo, maximo } = faixaDaMetrica(
      indicador.chave,
      valores.filter((valor): valor is number => valor !== null),
    )
    const pontos = valores.map((valor, indice) =>
      valor === null
        ? null
        : {
            x: x(indice),
            y: base - ((valor - minimo) / (maximo - minimo)) * altura,
            valor,
          },
    )
    const caminho = caminhoSuave(pontos)
    const primeiro = pontos[0]
    const ultimo = pontos[pontos.length - 1]
    const area =
      pontos.every(Boolean) && primeiro && ultimo
        ? `${caminho} L ${ultimo.x} ${base} L ${primeiro.x} ${base} Z`
        : ''
    return { ...indicador, minimo, maximo, pontos, caminho, area }
  })
}

export function GraficoConfiabilidade({
  serie,
  metrica,
  equipamento,
  selecionarMetrica,
  aoSelecionarPeriodo,
  inspecaoSolicitada,
}: {
  serie: SerieConfiabilidade[]
  metrica: MetricaConfiabilidade
  equipamento: string
  selecionarMetrica: (metrica: MetricaConfiabilidade) => void
  aoSelecionarPeriodo?: (periodo: string) => void
  inspecaoSolicitada?: { periodo: string } | null
}) {
  const raiz = useRef<HTMLDivElement>(null)
  const [ativo, definirAtivo] = useState<Ativo | null>(null)
  const linhas = montarLinhas(serie)
  const assinatura = `${equipamento}-${serie.map((item) => `${item.periodo}:${item.mtbf}:${item.mttr}:${item.disponibilidade}`).join('|')}`
  const destaque = ativo?.chave ?? metrica
  const indiceSelecionado = serie.findIndex((item) => item.periodo === inspecaoSolicitada?.periodo)

  useLayoutEffect(() => {
    if (indiceSelecionado >= 0) {
      definirAtivo({ chave: metrica, indice: indiceSelecionado, origem: 'toque' })
    }
  }, [inspecaoSolicitada, indiceSelecionado, metrica, equipamento])

  useAnimacaoGrafico(raiz, assinatura, (finalizar) => {
    const curvasSolidas = svg.createDrawable(
      '.confiabilidade-serie:not([data-metrica="mttr"]) .confiabilidade-traco',
    )
    if (curvasSolidas.length)
      animate(curvasSolidas, {
        draw: ['0 0', '0 1'],
        duration: 750,
        delay: stagger(110),
        ease: 'out(3)',
        onComplete: finalizar,
      })
    else finalizar()
    animate('.confiabilidade-serie[data-metrica="mttr"] .confiabilidade-traco', {
      opacity: [0, 1],
      duration: 520,
      delay: 140,
      ease: 'out(3)',
    })
    animate('.confiabilidade-area', {
      opacity: [0, 1],
      duration: 620,
      delay: stagger(100),
      ease: 'out(2)',
    })
    animate('.confiabilidade-ponto', {
      opacity: [0, 1],
      scale: [0.85, 1],
      duration: 360,
      delay: stagger(35),
      ease: 'out(3)',
    })
  })

  function ultimoIndice(chave: MetricaConfiabilidade) {
    for (let indice = serie.length - 1; indice >= 0; indice--)
      if (serie[indice][chave] !== null) return indice
    return 0
  }

  function ativar(chave: MetricaConfiabilidade, indice: number, origem: Ativo['origem']) {
    if (serie[indice]?.[chave] !== null && serie[indice]?.[chave] !== undefined) {
      definirAtivo((atual) =>
        atual?.chave === chave && atual.indice === indice && atual.origem === origem
          ? atual
          : { chave, indice, origem },
      )
      if (origem !== 'ponteiro') aoSelecionarPeriodo?.(serie[indice].periodo)
    }
  }

  function limpar(origem: Ativo['origem']) {
    definirAtivo((atual) => (atual?.origem === origem ? null : atual))
  }

  function indiceDoPonteiro(elemento: SVGPathElement, clientX: number) {
    const retangulo = elemento.ownerSVGElement?.getBoundingClientRect()
    if (!retangulo) return 0
    const posicao = ((clientX - retangulo.left) / retangulo.width) * largura
    return Math.max(
      0,
      Math.min(
        serie.length - 1,
        Math.round(((posicao - esquerda) / (direita - esquerda)) * (serie.length - 1)),
      ),
    )
  }

  const alvo = ativo ?? { chave: metrica, indice: ultimoIndice(metrica), origem: 'foco' as const }
  const linhaAtiva = linhas.find((linha) => linha.chave === alvo.chave)
  const pontoAtivo = linhaAtiva?.pontos[alvo.indice]
  const indicadorAtivo = indicadores.find((item) => item.chave === alvo.chave)
  const abaixo = pontoAtivo ? pontoAtivo.y < 150 : false
  const tooltipX = pontoAtivo ? (Math.max(170, Math.min(750, pontoAtivo.x)) / largura) * 100 : 50
  const tooltipY = pontoAtivo ? ((pontoAtivo.y + (abaixo ? 18 : -18)) / 330) * 100 : 25

  if (!serie.length || linhas.every((linha) => !linha.caminho))
    return (
      <p className="confiabilidade-vazio" role="status">
        Sem dados suficientes para desenhar estes indicadores no período.
      </p>
    )

  return (
    <div className="confiabilidade-visual" ref={raiz}>
      <div className="confiabilidade-legenda" role="group" aria-label="Séries do gráfico">
        {linhas.map((linha) => {
          const indicador = indicadores.find((item) => item.chave === linha.chave)
          const unidade = linha.chave === 'disponibilidade' ? '%' : ' h'
          return (
            <button
              key={linha.chave}
              type="button"
              data-metrica={linha.chave}
              aria-pressed={metrica === linha.chave}
              aria-describedby="confiabilidade-tooltip"
              aria-label={`Série ${linha.nome}. Escala de ${linha.minimo} a ${linha.maximo}${unidade}. ${indicador?.explicacao}`}
              onClick={() => {
                selecionarMetrica(linha.chave)
                ativar(linha.chave, ultimoIndice(linha.chave), 'toque')
              }}
              onMouseEnter={() => ativar(linha.chave, ultimoIndice(linha.chave), 'ponteiro')}
              onMouseLeave={() => limpar('ponteiro')}
              onFocus={() => ativar(linha.chave, ultimoIndice(linha.chave), 'foco')}
              onBlur={() => limpar('foco')}
            >
              <span className="confiabilidade-legenda-traco" aria-hidden="true" />
              <span>{linha.nome}</span>
              <small>
                {linha.minimo}–{linha.maximo}
                {unidade}
              </small>
            </button>
          )
        })}
      </div>
      <p className="confiabilidade-escala-nota">
        Escalas próprias por indicador: compare a tendência de cada linha, não a altura entre
        linhas.
      </p>
      <div className="confiabilidade-grafico-rolagem">
        <div className="confiabilidade-grafico" data-destaque={destaque}>
          <svg viewBox="0 0 920 330" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
            <defs>
              <pattern
                id="confiabilidade-pontos"
                width="10"
                height="10"
                patternUnits="userSpaceOnUse"
              >
                <circle className="confiabilidade-ponto-fundo" cx="1" cy="1" r=".85" />
              </pattern>
            </defs>
            <rect
              className="confiabilidade-fundo-pontilhado"
              x={esquerda}
              y={topo}
              width={direita - esquerda}
              height={altura}
              fill="url(#confiabilidade-pontos)"
            />
            {[0, 1, 2, 3, 4].map((indice) => (
              <line
                key={indice}
                className="confiabilidade-grade"
                x1={esquerda}
                x2={direita}
                y1={topo + (indice * altura) / 4}
                y2={topo + (indice * altura) / 4}
              />
            ))}
            {serie.map((item, indice) => {
              const x = esquerda + (indice * (direita - esquerda)) / Math.max(1, serie.length - 1)
              return (
                <g key={item.periodo}>
                  <line
                    className="confiabilidade-grade-vertical"
                    x1={x}
                    x2={x}
                    y1={topo}
                    y2={base}
                  />
                  <text className="confiabilidade-mes" x={x} y="310" textAnchor="middle">
                    {mostrarPeriodo(item.periodo)}
                  </text>
                </g>
              )
            })}
            {linhas.map((linha) => (
              <g
                className={`confiabilidade-serie${destaque === linha.chave ? ' confiabilidade-serie-ativa' : ''}`}
                data-metrica={linha.chave}
                key={linha.chave}
              >
                {linha.area && <path className="confiabilidade-area" d={linha.area} />}
                <path className="confiabilidade-traco" d={linha.caminho} />
                {linha.pontos.map(
                  (ponto, indice) =>
                    ponto && (
                      <circle
                        className="confiabilidade-ponto"
                        key={serie[indice].periodo}
                        cx={ponto.x}
                        cy={ponto.y}
                        r="4.5"
                      />
                    ),
                )}
                <path
                  className="confiabilidade-alvo-linha"
                  d={linha.caminho}
                  onMouseEnter={(evento) =>
                    ativar(
                      linha.chave,
                      indiceDoPonteiro(evento.currentTarget, evento.clientX),
                      'ponteiro',
                    )
                  }
                  onMouseMove={(evento) =>
                    ativar(
                      linha.chave,
                      indiceDoPonteiro(evento.currentTarget, evento.clientX),
                      'ponteiro',
                    )
                  }
                  onMouseLeave={() => limpar('ponteiro')}
                  onClick={(evento) => {
                    selecionarMetrica(linha.chave)
                    ativar(
                      linha.chave,
                      indiceDoPonteiro(evento.currentTarget, evento.clientX),
                      'toque',
                    )
                  }}
                  onPointerDown={(evento) => {
                    if (evento.pointerType === 'touch') {
                      selecionarMetrica(linha.chave)
                      ativar(
                        linha.chave,
                        indiceDoPonteiro(evento.currentTarget, evento.clientX),
                        'toque',
                      )
                    }
                  }}
                />
              </g>
            ))}
            {ativo && pontoAtivo && (
              <g className="confiabilidade-inspecao">
                <line x1={pontoAtivo.x} x2={pontoAtivo.x} y1={topo} y2={base} />
                <circle cx={pontoAtivo.x} cy={pontoAtivo.y} r="8" data-metrica={ativo.chave} />
              </g>
            )}
          </svg>
          <div
            id="confiabilidade-tooltip"
            className="confiabilidade-tooltip"
            role="tooltip"
            aria-hidden={!ativo || !pontoAtivo}
            data-show={Boolean(ativo && pontoAtivo)}
            data-abaixo={abaixo}
            style={{ left: `${tooltipX}%`, top: `${tooltipY}%` }}
          >
            <span>
              {indicadorAtivo?.nome} ·{' '}
              {serie[alvo.indice] && mostrarPeriodo(serie[alvo.indice].periodo)}
            </span>
            <strong>{mostrarMetrica(pontoAtivo?.valor ?? null, alvo.chave)}</strong>
            <small>{indicadorAtivo?.explicacao}</small>
            <em>{indicadorAtivo?.formula}</em>
          </div>
        </div>
      </div>
      <p className="confiabilidade-rolagem-aviso">Deslize o gráfico para ver todos os meses.</p>
    </div>
  )
}
