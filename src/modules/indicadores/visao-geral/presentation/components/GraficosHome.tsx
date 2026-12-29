import { animate } from 'animejs'
import { useEffect, useRef, useState } from 'react'
import { useAnimacaoGrafico } from '../../../../../components/hooks/useAnimacaoGrafico'
import '../styles/GraficosHome.css'

export type Fatia = { nome: string; valor: number; cor: string; situacao: string }

export function PizzaInspecoes({
  fatias,
  situacaoSelecionada,
  aoSelecionar,
}: {
  fatias: Fatia[]
  situacaoSelecionada: string
  aoSelecionar: (situacao: string) => void
}) {
  const raiz = useRef<HTMLDivElement>(null)
  const [realce, definirRealce] = useState<string | null>(null)
  const total = fatias.reduce((soma, item) => soma + item.valor, 0)
  const assinatura = fatias.map((item) => `${item.situacao}:${item.valor}`).join(',')
  const selecionada = fatias.find(
    (item) => item.situacao === (realce ?? situacaoSelecionada) && item.valor > 0,
  )
  const alternar = (situacao: string) =>
    aoSelecionar(situacaoSelecionada === situacao ? '' : situacao)
  const concluidas = fatias.find((item) => item.situacao === 'CONCLUIDA')?.valor ?? 0
  useAnimacaoGrafico(raiz, assinatura, (finalizar) => {
    const elementos = raiz.current?.querySelectorAll<SVGCircleElement>('[data-fatia]') ?? []
    if (!elementos.length) {
      finalizar()
      return
    }
    elementos.forEach((elemento, indice) => {
      animate(elemento, {
        strokeDasharray: ['0 100', elemento.getAttribute('stroke-dasharray')!],
        duration: 850,
        delay: indice * 80,
        ease: 'out(3)',
        onComplete: () => {
          if (indice === elementos.length - 1) finalizar()
        },
      })
    })
  })
  let acumulado = 0

  return (
    <div ref={raiz} className="home-pizza home-grafico">
      <div className="home-grafico-resumo">
        <div>
          <span>Concluídas no conjunto</span>
          <strong>
            {concluidas}
            <small> de {total}</small>
          </strong>
        </div>
        <div className="home-grafico-participacao">
          <strong>{total ? Math.round((concluidas / total) * 100) : 0}%</strong>
          <span>participação</span>
        </div>
      </div>
      <div className="home-pizza-corpo">
        <div className="home-pizza-desenho" onPointerLeave={() => definirRealce(null)}>
          <svg
            viewBox="0 0 220 220"
            role="img"
            aria-label={`Distribuição de ${total} inspeções por situação`}
          >
            <circle
              cx="110"
              cy="110"
              r="82"
              fill="none"
              stroke="var(--flapa-borda-suave)"
              strokeWidth="32"
            />
            {total > 0 &&
              fatias.map((item) => {
                const percentual = (item.valor / total) * 100
                const inicio = acumulado
                acumulado += percentual
                const intervalo = percentual === 100 ? 0 : Math.min(0.9, percentual * 0.2)
                return (
                  item.valor > 0 && (
                    <circle
                      key={item.situacao}
                      data-fatia={item.situacao}
                      cx="110"
                      cy="110"
                      r="82"
                      fill="none"
                      pathLength="100"
                      stroke={item.cor}
                      strokeWidth="32"
                      transform="rotate(-90 110 110)"
                      strokeDasharray={`${percentual - intervalo} 100`}
                      strokeDashoffset={-inicio}
                      data-realce={selecionada?.situacao === item.situacao}
                      data-atenuado={!!selecionada && selecionada.situacao !== item.situacao}
                      onPointerEnter={(evento) => {
                        if (evento.pointerType !== 'touch') definirRealce(item.situacao)
                      }}
                      onClick={() => alternar(item.situacao)}
                    >
                      <title>
                        {item.nome}, {item.valor}, {Math.round(percentual)}%
                      </title>
                    </circle>
                  )
                )
              })}
          </svg>
          <div className="home-pizza-total" aria-hidden="true">
            <strong>
              {selecionada ? `${Math.round((selecionada.valor / total) * 100)}%` : total}
            </strong>
            <span>{selecionada?.nome ?? (total === 1 ? 'inspeção' : 'inspeções')}</span>
          </div>
        </div>
        <ul className="home-legenda">
          {fatias.map((item) => (
            <li key={item.situacao} data-realce={selecionada?.situacao === item.situacao}>
              <button
                type="button"
                onClick={() => alternar(item.situacao)}
                aria-pressed={situacaoSelecionada === item.situacao}
                onPointerEnter={(evento) => {
                  if (evento.pointerType !== 'touch') definirRealce(item.situacao)
                }}
                onPointerLeave={() => definirRealce(null)}
                onFocus={() => definirRealce(item.situacao)}
                onBlur={() => definirRealce(null)}
                aria-label={`Consultar ${item.nome}, ${item.valor} inspeções`}
              >
                <i style={{ background: item.cor }} />
                <span className="home-legenda-nome">{item.nome}</span>
                <strong>{item.valor}</strong>
                <small>{total ? Math.round((item.valor / total) * 100) : 0}%</small>
                <span className="home-legenda-trilho" aria-hidden="true">
                  <span
                    style={{
                      width: `${total ? (item.valor / total) * 100 : 0}%`,
                      background: item.cor,
                    }}
                  />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {!total && <p className="home-vazio">Nenhuma inspeção no período selecionado.</p>}
      <div className="home-grafico-rodape">
        <span>Selecione uma situação para consultar</span>
      </div>
    </div>
  )
}

export function NumeroAnimado({ valor }: { valor: number }) {
  const elemento = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!elemento.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const contador = { valor: 0 }
    const animacao = animate(contador, {
      valor,
      duration: 550,
      ease: 'out(3)',
      onUpdate: () => {
        if (elemento.current) elemento.current.textContent = String(Math.round(contador.valor))
      },
    })
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const parar = () => {
      if (media.matches) {
        animacao.cancel()
        if (elemento.current) elemento.current.textContent = String(valor)
      }
    }
    media.addEventListener('change', parar)
    return () => {
      media.removeEventListener('change', parar)
      animacao.cancel()
    }
  }, [valor])
  return (
    <>
      <span ref={elemento} aria-hidden="true">
        {valor}
      </span>
      <span className="visually-hidden">{valor}</span>
    </>
  )
}
