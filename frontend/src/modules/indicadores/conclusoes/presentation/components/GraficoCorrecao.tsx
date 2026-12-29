import { useState } from 'react'

export function GraficoCorrecao({
  total,
  sanadas,
  percentual,
}: {
  total: number
  sanadas: number
  percentual: number
}) {
  const [realce, definirRealce] = useState<'sanadas' | 'pendentes' | null>(null)
  const restantes = total - sanadas
  const verdes = total ? (sanadas / total) * 100 : 0
  const vermelhas = total ? (restantes / total) * 100 : 0
  return (
    <section
      id="conclusoes-grafico-correcao"
      className="conclusoes-correcao"
      aria-label="Correção das não conformidades"
    >
      <div className="conclusoes-correcao-cabecalho">
        <h3>Correção das não conformidades</h3>
        <span>{total} NC no período filtrado</span>
      </div>
      <div className="conclusoes-correcao-corpo">
        <div
          className="conclusoes-correcao-pizza"
          role="img"
          aria-label={`${percentual}% de não conformidades sanadas, ${sanadas} de ${total}`}
        >
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <circle
              cx="100"
              cy="100"
              r="76"
              fill="none"
              stroke="var(--flapa-borda-suave)"
              strokeWidth="24"
            />
            {total > 0 && (
              <>
                <circle
                  cx="100"
                  cy="100"
                  r="76"
                  pathLength="100"
                  fill="none"
                  stroke="#bd304a"
                  strokeWidth="24"
                  strokeDasharray={`${vermelhas} ${100 - vermelhas}`}
                  strokeDashoffset={-verdes}
                  transform="rotate(-90 100 100)"
                  opacity={realce === 'sanadas' ? 0.35 : 1}
                />
                <circle
                  cx="100"
                  cy="100"
                  r="76"
                  pathLength="100"
                  fill="none"
                  stroke="#13805e"
                  strokeWidth="24"
                  strokeDasharray={`${verdes} ${100 - verdes}`}
                  transform="rotate(-90 100 100)"
                  opacity={realce === 'pendentes' ? 0.35 : 1}
                />
              </>
            )}
          </svg>
          <div>
            <strong>{percentual}%</strong>
            <span>sanadas</span>
          </div>
        </div>
        <div className="conclusoes-correcao-legenda">
          <button
            type="button"
            onPointerEnter={() => definirRealce('sanadas')}
            onPointerLeave={() => definirRealce(null)}
            onFocus={() => definirRealce('sanadas')}
            onBlur={() => definirRealce(null)}
          >
            <i data-tom="verde" />
            <span>Sanadas</span>
            <strong>{sanadas}</strong>
            <small>{percentual}%</small>
          </button>
          <button
            type="button"
            onPointerEnter={() => definirRealce('pendentes')}
            onPointerLeave={() => definirRealce(null)}
            onFocus={() => definirRealce('pendentes')}
            onBlur={() => definirRealce(null)}
          >
            <i data-tom="vermelho" />
            <span>Sem resolução registrada</span>
            <strong>{restantes}</strong>
            <small>{total ? 100 - percentual : 0}%</small>
          </button>
        </div>
      </div>
      {!total && <p>Nenhuma NC identificada no período e tipo selecionados.</p>}
    </section>
  )
}
