import { useEffect, useRef, useState } from 'react'
import { diaBrasil } from '../../../historico/domain/dados'
import '../../../../../components/periodo/FiltroPeriodo.css'

type Props = {
  frente: string
  frentes: string[]
  dias: number
  inicio: string
  fim: string
  inicioPersonalizado: string
  fimPersonalizado: string
  aoMudarFrente: (valor: string) => void
  aoMudarDias: (valor: number) => void
  aoMudarInicio: (valor: string) => void
  aoMudarFim: (valor: string) => void
}

const dataLonga = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})
const mesAno = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })
const diaMes = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' })

function dataLocal(valor: string) {
  return new Date(`${valor}T12:00:00`)
}
function diaISO(valor: Date) {
  return `${valor.getFullYear()}-${String(valor.getMonth() + 1).padStart(2, '0')}-${String(valor.getDate()).padStart(2, '0')}`
}

export function FiltroPeriodoHome({
  frente,
  frentes,
  dias,
  inicio,
  fim,
  inicioPersonalizado,
  fimPersonalizado,
  aoMudarFrente,
  aoMudarDias,
  aoMudarInicio,
  aoMudarFim,
}: Props) {
  const [aberto, definirAberto] = useState(false)
  const [aguardandoFim, definirAguardandoFim] = useState(false)
  const [mes, definirMes] = useState(() => {
    const data = dataLocal(fim)
    return new Date(data.getFullYear(), data.getMonth(), 1)
  })
  const raiz = useRef<HTMLDivElement>(null)
  const gatilho = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!aberto) return
    function aoClicarFora(evento: PointerEvent) {
      if (raiz.current && !raiz.current.contains(evento.target as Node)) definirAberto(false)
    }
    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
        definirAberto(false)
        gatilho.current?.focus()
      }
    }
    document.addEventListener('pointerdown', aoClicarFora)
    document.addEventListener('keydown', aoTeclar)
    return () => {
      document.removeEventListener('pointerdown', aoClicarFora)
      document.removeEventListener('keydown', aoTeclar)
    }
  }, [aberto])

  const inicioMes = new Date(mes.getFullYear(), mes.getMonth(), 1)
  const deslocamento = (inicioMes.getDay() + 6) % 7
  const diasNoMes = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate()
  const celulas = Array.from(
    { length: Math.ceil((deslocamento + diasNoMes) / 7) * 7 },
    (_, indice) => {
      const dia = indice - deslocamento + 1
      return dia > 0 && dia <= diasNoMes ? dia : null
    },
  )

  function selecionarDia(data: string) {
    aoMudarDias(0)
    if (!aguardandoFim) {
      aoMudarInicio(data)
      aoMudarFim(data)
      definirAguardandoFim(true)
    } else {
      aoMudarInicio(data < inicioPersonalizado ? data : inicioPersonalizado)
      aoMudarFim(data < inicioPersonalizado ? inicioPersonalizado : data)
      definirAguardandoFim(false)
    }
  }

  const rotuloPeriodo =
    inicio &&
    fim &&
    !Number.isNaN(dataLocal(inicio).getTime()) &&
    !Number.isNaN(dataLocal(fim).getTime())
      ? `${diaMes.format(dataLocal(inicio))} – ${diaMes.format(dataLocal(fim))}`
      : 'Defina um intervalo válido'
  return (
    <div className="home-filtro-periodo" ref={raiz}>
      <button
        ref={gatilho}
        type="button"
        className="home-filtro-gatilho"
        aria-expanded={aberto}
        aria-controls="home-filtro-painel"
        onClick={() => definirAberto(!aberto)}
      >
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <rect x="2.5" y="4.5" width="15" height="13" rx="2" />
          <path d="M6 2.5v4M14 2.5v4M2.5 8.5h15" />
        </svg>
        <span>
          <strong>Filtrar período</strong>
          <small>
            {rotuloPeriodo} · {frente || 'Todas as frentes'}
          </small>
        </span>
        <svg className="home-filtro-seta" viewBox="0 0 20 20" aria-hidden="true">
          <path d="m5 7 5 5 5-5" />
        </svg>
      </button>
      {aberto && (
        <div
          id="home-filtro-painel"
          className="home-filtro-painel"
          role="group"
          aria-label="Filtros do resumo do período"
        >
          <div className="home-filtro-campos">
            <label>
              Frente
              <select value={frente} onChange={(evento) => aoMudarFrente(evento.target.value)}>
                <option value="">Todas as frentes</option>
                {frentes.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label>
              Período
              <select
                value={dias}
                onChange={(evento) => {
                  aoMudarDias(Number(evento.target.value))
                  definirAguardandoFim(false)
                }}
              >
                <option value={7}>Última semana</option>
                <option value={30}>Último mês</option>
                <option value={0}>Personalizado</option>
              </select>
            </label>
          </div>
          <div className="home-calendario">
            <div className="home-calendario-topo">
              <strong>{mesAno.format(mes)}</strong>
              <div>
                <button
                  type="button"
                  aria-label="Mês anterior"
                  onClick={() => definirMes(new Date(mes.getFullYear(), mes.getMonth() - 1, 1))}
                >
                  ‹
                </button>
                <button
                  type="button"
                  aria-label="Próximo mês"
                  onClick={() => definirMes(new Date(mes.getFullYear(), mes.getMonth() + 1, 1))}
                >
                  ›
                </button>
              </div>
            </div>
            <div
              className="home-calendario-grade"
              role="group"
              aria-label="Selecionar intervalo no calendário"
            >
              {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((dia) => (
                <span key={dia} aria-hidden="true">
                  {dia}
                </span>
              ))}
              {celulas.map((dia, indice) => {
                if (!dia) return <span key={indice} aria-hidden="true" />
                const data = diaISO(new Date(mes.getFullYear(), mes.getMonth(), dia))
                const noIntervalo = data >= inicio && data <= fim
                return (
                  <button
                    type="button"
                    key={data}
                    aria-label={dataLonga.format(dataLocal(data))}
                    aria-pressed={data === inicio || data === fim}
                    data-intervalo={noIntervalo}
                    data-extremo={data === inicio || data === fim}
                    data-hoje={data === diaBrasil(new Date())}
                    onClick={() => selecionarDia(data)}
                  >
                    {dia}
                  </button>
                )
              })}
            </div>
          </div>
          {dias === 0 && (
            <div className="home-filtro-campos home-filtro-datas">
              <label>
                Data inicial
                <input
                  type="date"
                  value={inicioPersonalizado}
                  onChange={(evento) => {
                    aoMudarInicio(evento.target.value)
                    definirAguardandoFim(false)
                  }}
                />
              </label>
              <label>
                Data final
                <input
                  type="date"
                  value={fimPersonalizado}
                  onChange={(evento) => {
                    aoMudarFim(evento.target.value)
                    definirAguardandoFim(false)
                  }}
                />
              </label>
            </div>
          )}
          <p className="home-filtro-ajuda">
            {aguardandoFim
              ? 'Selecione a data final.'
              : 'Toque em duas datas para definir o intervalo.'}
          </p>
        </div>
      )}
    </div>
  )
}
