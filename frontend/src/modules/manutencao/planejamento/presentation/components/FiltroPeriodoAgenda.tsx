import { useEffect, useRef, useState } from 'react'
import '../../../../../components/periodo/FiltroPeriodo.css'
import { diaSaoPaulo, somarDias } from '../../domain/datas'

type ModoAgenda = 'ESTA_SEMANA' | 'PROXIMA_SEMANA' | 'SEMANA_PASSADA' | 'PERSONALIZADO'

type Props = {
  primeiroDia: string
  aoAlterarPrimeiroDia: (novoDia: string) => void
}

const dataLonga = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})
const mesAno = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })

function dataLocal(valor: string) {
  return new Date(`${valor}T12:00:00`)
}

function diaISO(valor: Date) {
  return `${valor.getFullYear()}-${String(valor.getMonth() + 1).padStart(2, '0')}-${String(valor.getDate()).padStart(2, '0')}`
}

export function FiltroPeriodoAgenda({ primeiroDia, aoAlterarPrimeiroDia }: Props) {
  const [aberto, definirAberto] = useState(false)
  const [mes, definirMes] = useState(() => {
    const base = dataLocal(primeiroDia)
    return new Date(base.getFullYear(), base.getMonth(), 1)
  })

  const raiz = useRef<HTMLDivElement>(null)
  const gatilho = useRef<HTMLButtonElement>(null)

  const hoje = diaSaoPaulo()
  const proximaSemana = somarDias(hoje, 7)
  const semanaPassada = somarDias(hoje, -7)
  const ultimoDia = somarDias(primeiroDia, 6)

  const modoAtual: ModoAgenda =
    primeiroDia === hoje
      ? 'ESTA_SEMANA'
      : primeiroDia === proximaSemana
        ? 'PROXIMA_SEMANA'
        : primeiroDia === semanaPassada
          ? 'SEMANA_PASSADA'
          : 'PERSONALIZADO'

  useEffect(() => {
    const base = dataLocal(primeiroDia)
    if (!Number.isNaN(base.getTime())) {
      definirMes(new Date(base.getFullYear(), base.getMonth(), 1))
    }
  }, [primeiroDia])

  useEffect(() => {
    if (!aberto) return
    function aoClicarFora(evento: PointerEvent) {
      if (raiz.current && !raiz.current.contains(evento.target as Node)) {
        definirAberto(false)
      }
    }
    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
        evento.preventDefault()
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

  function aplicarModo(novoModo: ModoAgenda) {
    if (novoModo === 'ESTA_SEMANA') {
      aoAlterarPrimeiroDia(hoje)
      return
    }
    if (novoModo === 'PROXIMA_SEMANA') {
      aoAlterarPrimeiroDia(proximaSemana)
      return
    }
    if (novoModo === 'SEMANA_PASSADA') {
      aoAlterarPrimeiroDia(semanaPassada)
    }
  }

  return (
    <div className="equipe-filtro" ref={raiz}>
      <button
        ref={gatilho}
        type="button"
        className="equipe-filtro-gatilho"
        aria-expanded={aberto}
        aria-controls="equipe-filtro-semana"
        onClick={() => definirAberto(!aberto)}
      >
        Escolher período<span aria-hidden="true">⌄</span>
      </button>

      {aberto && (
        <div
          id="equipe-filtro-semana"
          className="home-filtro-painel equipe-filtro-calendario-painel"
          role="group"
          aria-label="Escolher período da agenda"
        >
          <div className="home-filtro-campos home-filtro-campo-unico">
            <label>
              Período
              <select
                value={modoAtual}
                onChange={(evento) => aplicarModo(evento.target.value as ModoAgenda)}
              >
                <option value="ESTA_SEMANA">Esta semana</option>
                <option value="PROXIMA_SEMANA">Próxima semana</option>
                <option value="SEMANA_PASSADA">Semana passada</option>
                <option value="PERSONALIZADO">Data específica</option>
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
              aria-label="Selecionar início da semana no calendário"
            >
              {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((dia) => (
                <span key={dia} aria-hidden="true">
                  {dia}
                </span>
              ))}
              {celulas.map((dia, indice) => {
                if (!dia) return <span key={indice} aria-hidden="true" />
                const data = diaISO(new Date(mes.getFullYear(), mes.getMonth(), dia))
                const naSemana = data >= primeiroDia && data <= ultimoDia
                const extremo = data === primeiroDia || data === ultimoDia
                return (
                  <button
                    type="button"
                    key={data}
                    aria-label={dataLonga.format(dataLocal(data))}
                    aria-pressed={data === primeiroDia}
                    data-intervalo={naSemana}
                    data-extremo={extremo}
                    data-hoje={data === hoje}
                    onClick={() => aoAlterarPrimeiroDia(data)}
                  >
                    {dia}
                  </button>
                )
              })}
            </div>
          </div>

          {modoAtual === 'PERSONALIZADO' && (
            <div className="home-filtro-campos home-filtro-campo-unico home-filtro-datas">
              <label>
                Semana a partir de
                <input
                  type="date"
                  value={primeiroDia}
                  onChange={(evento) => {
                    if (evento.target.value) aoAlterarPrimeiroDia(evento.target.value)
                  }}
                />
              </label>
            </div>
          )}

          <div className="home-filtro-rodape">
            <p className="home-filtro-ajuda">Exibe 7 dias a partir da data escolhida.</p>
            {primeiroDia !== hoje && (
              <button
                type="button"
                className="home-filtro-limpar"
                onClick={() => aoAlterarPrimeiroDia(hoje)}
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
