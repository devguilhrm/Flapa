import { useEffect, useRef, useState } from 'react'
import '../../../../../components/periodo/FiltroPeriodo.css'

type ModoPeriodo = 'TODOS' | 'HOJE' | '7' | '30' | 'MES_PASSADO' | '0'

type Props = {
  rotulo?: string
  inicio: string
  fim: string
  aoAlterarPeriodo: (inicio: string, fim: string) => void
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

export function FiltroPeriodoOcorrencias({
  inicio,
  fim,
  aoAlterarPeriodo,
  rotulo = 'Filtrar ocorrências por período',
}: Props) {
  const [aberto, definirAberto] = useState(false)
  const [aguardandoFim, definirAguardandoFim] = useState(false)
  const [modoSelecionado, definirModoSelecionado] = useState<ModoPeriodo>('TODOS')
  const [mes, definirMes] = useState(() => {
    const base = fim ? dataLocal(fim) : new Date()
    return new Date(base.getFullYear(), base.getMonth(), 1)
  })

  const raiz = useRef<HTMLDivElement>(null)
  const gatilho = useRef<HTMLButtonElement>(null)

  const modoAtual: ModoPeriodo = !inicio && !fim ? 'TODOS' : modoSelecionado

  useEffect(() => {
    if (!aberto) return
    function aoClicarFora(evento: PointerEvent) {
      if (raiz.current && !raiz.current.contains(evento.target as Node)) {
        definirAberto(false)
      }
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

  function aplicarModo(novoModo: ModoPeriodo) {
    definirModoSelecionado(novoModo)
    definirAguardandoFim(false)
    const agora = new Date()
    const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate())

    if (novoModo === 'TODOS') {
      aoAlterarPeriodo('', '')
      return
    }
    if (novoModo === 'HOJE') {
      const iso = diaISO(hoje)
      aoAlterarPeriodo(iso, iso)
      definirMes(new Date(hoje.getFullYear(), hoje.getMonth(), 1))
      return
    }
    if (novoModo === '7') {
      const ini = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 6)
      aoAlterarPeriodo(diaISO(ini), diaISO(hoje))
      definirMes(new Date(hoje.getFullYear(), hoje.getMonth(), 1))
      return
    }
    if (novoModo === '30') {
      const ini = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 29)
      aoAlterarPeriodo(diaISO(ini), diaISO(hoje))
      definirMes(new Date(hoje.getFullYear(), hoje.getMonth(), 1))
      return
    }
    if (novoModo === 'MES_PASSADO') {
      const ini = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1)
      const fimMes = new Date(hoje.getFullYear(), hoje.getMonth(), 0)
      aoAlterarPeriodo(diaISO(ini), diaISO(fimMes))
      definirMes(new Date(ini.getFullYear(), ini.getMonth(), 1))
      return
    }
    if (!inicio || !fim) {
      const iso = diaISO(hoje)
      aoAlterarPeriodo(iso, iso)
    }
  }

  function selecionarDia(data: string) {
    definirModoSelecionado('0')
    if (!aguardandoFim || !inicio) {
      aoAlterarPeriodo(data, data)
      definirAguardandoFim(true)
    } else {
      aoAlterarPeriodo(data < inicio ? data : inicio, data < inicio ? inicio : data)
      definirAguardandoFim(false)
    }
  }

  const hojeISO = diaISO(new Date())
  const rotuloPeriodo =
    !inicio && !fim
      ? 'Todos os períodos'
      : !Number.isNaN(dataLocal(inicio).getTime()) && !Number.isNaN(dataLocal(fim).getTime())
        ? inicio === fim
          ? diaMes.format(dataLocal(inicio))
          : `${diaMes.format(dataLocal(inicio))} – ${diaMes.format(dataLocal(fim))}`
        : 'Defina um intervalo válido'

  return (
    <div className="home-filtro-periodo" ref={raiz}>
      <button
        ref={gatilho}
        type="button"
        className="home-filtro-gatilho"
        aria-expanded={aberto}
        aria-controls="ocorrencias-filtro-periodo-painel"
        onClick={() => definirAberto(!aberto)}
      >
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <rect x="2.5" y="4.5" width="15" height="13" rx="2" />
          <path d="M6 2.5v4M14 2.5v4M2.5 8.5h15" />
        </svg>
        <span>
          <strong>{rotuloPeriodo}</strong>
        </span>
        <svg className="home-filtro-seta" viewBox="0 0 20 20" aria-hidden="true">
          <path d="m5 7 5 5 5-5" />
        </svg>
      </button>

      {aberto && (
        <div
          id="ocorrencias-filtro-periodo-painel"
          className="home-filtro-painel"
          role="group"
          aria-label={rotulo}
        >
          <div className="home-filtro-campos home-filtro-campo-unico">
            <label>
              Período
              <select
                value={modoAtual}
                onChange={(evento) => aplicarModo(evento.target.value as ModoPeriodo)}
              >
                <option value="TODOS">Todos os períodos</option>
                <option value="HOJE">Hoje</option>
                <option value="7">Última semana</option>
                <option value="30">Último mês</option>
                <option value="MES_PASSADO">Mês passado</option>
                <option value="0">Personalizado</option>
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
                const temIntervalo = Boolean(inicio && fim)
                const noIntervalo = temIntervalo && data >= inicio && data <= fim
                const extremo = temIntervalo && (data === inicio || data === fim)
                return (
                  <button
                    type="button"
                    key={data}
                    aria-label={dataLonga.format(dataLocal(data))}
                    aria-pressed={extremo}
                    data-intervalo={noIntervalo}
                    data-extremo={extremo}
                    data-hoje={data === hojeISO}
                    onClick={() => selecionarDia(data)}
                  >
                    {dia}
                  </button>
                )
              })}
            </div>
          </div>

          {modoAtual === '0' && (
            <div className="home-filtro-campos home-filtro-datas">
              <label>
                Data inicial
                <input
                  type="date"
                  value={inicio}
                  onChange={(evento) => {
                    aoAlterarPeriodo(evento.target.value, fim || evento.target.value)
                    definirAguardandoFim(false)
                  }}
                />
              </label>
              <label>
                Data final
                <input
                  type="date"
                  value={fim}
                  onChange={(evento) => {
                    aoAlterarPeriodo(inicio || evento.target.value, evento.target.value)
                    definirAguardandoFim(false)
                  }}
                />
              </label>
            </div>
          )}

          <div className="home-filtro-rodape">
            <p className="home-filtro-ajuda">
              {aguardandoFim
                ? 'Selecione a data final.'
                : 'Toque em duas datas para definir o intervalo.'}
            </p>
            {(inicio || fim) && (
              <button
                type="button"
                className="home-filtro-limpar"
                onClick={() => aplicarModo('TODOS')}
              >
                Limpar
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
