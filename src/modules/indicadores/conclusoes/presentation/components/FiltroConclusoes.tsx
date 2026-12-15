import { useEffect, useRef, useState } from 'react'
import { periodoConclusoes } from '../../../../../app/composicao/indicadores'
import { periodoConclusoesAtual, type TipoPeriodoConclusoes } from '../../domain/periodo'
import '../styles/FiltroConclusoes.css'

type Props = { periodo: TipoPeriodoConclusoes; aoMudar: (valor: TipoPeriodoConclusoes) => void }
const curto = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' })
const longo = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })
const mesAno = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })
const dataLocal = (valor: string) => new Date(`${valor}T12:00:00`)
const diaIso = (data: Date) =>
  `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`

export function FiltroConclusoes({ periodo, aoMudar }: Props) {
  const intervalo = periodoConclusoesAtual(periodo, new Date())
  const [aberto, definirAberto] = useState(false)
  const [inicio, definirInicio] = useState(intervalo.inicio)
  const [fim, definirFim] = useState(intervalo.fim)
  const [escolhendoFim, definirEscolhendoFim] = useState(false)
  const [mes, definirMes] = useState(() => {
    const data = dataLocal(intervalo.fim)
    return new Date(data.getFullYear(), data.getMonth(), 1)
  })
  const raiz = useRef<HTMLDivElement>(null)
  const gatilho = useRef<HTMLButtonElement>(null)
  const valido = Boolean(
    inicio &&
      fim &&
      inicio <= fim &&
      /^\d{4}-\d{2}-\d{2}$/.test(inicio) &&
      /^\d{4}-\d{2}-\d{2}$/.test(fim),
  )

  useEffect(() => {
    if (!aberto) return
    const fora = (evento: PointerEvent) => {
      if (!raiz.current?.contains(evento.target as Node)) definirAberto(false)
    }
    const teclado = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') {
        definirAberto(false)
        gatilho.current?.focus()
      }
    }
    document.addEventListener('pointerdown', fora)
    document.addEventListener('keydown', teclado)
    return () => {
      document.removeEventListener('pointerdown', fora)
      document.removeEventListener('keydown', teclado)
    }
  }, [aberto])

  function aplicar(valor: TipoPeriodoConclusoes) {
    aoMudar(valor)
    periodoConclusoes.salvar(valor)
    definirAberto(false)
    definirEscolhendoFim(false)
  }
  function escolher(data: string) {
    if (!escolhendoFim) {
      definirInicio(data)
      definirFim(data)
      definirEscolhendoFim(true)
    } else {
      definirInicio(data < inicio ? data : inicio)
      definirFim(data < inicio ? inicio : data)
      definirEscolhendoFim(false)
    }
  }
  const primeiro = new Date(mes.getFullYear(), mes.getMonth(), 1)
  const deslocamento = (primeiro.getDay() + 6) % 7
  const diasNoMes = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate()
  const celulas = Array.from(
    { length: Math.ceil((deslocamento + diasNoMes) / 7) * 7 },
    (_, indice) => indice - deslocamento + 1,
  )

  return (
    <div className="conclusoes-filtro" ref={raiz}>
      <div className="conclusoes-atalhos" role="group" aria-label="Período das conclusões">
        {(
          [
            ['7', '7 dias'],
            ['30', '30 dias'],
            ['90', '90 dias'],
            ['mes', 'Este mês'],
          ] as const
        ).map(([tipo, rotulo]) => (
          <button
            key={tipo}
            type="button"
            aria-pressed={periodo.tipo === tipo}
            onClick={() => aplicar({ tipo })}
          >
            {rotulo}
          </button>
        ))}
        <button
          ref={gatilho}
          type="button"
          aria-expanded={aberto}
          aria-controls="conclusoes-calendario"
          aria-pressed={periodo.tipo === 'personalizado'}
          onClick={() => {
            definirInicio(intervalo.inicio)
            definirFim(intervalo.fim)
            definirAberto(!aberto)
          }}
        >
          Personalizado
        </button>
      </div>
      <span className="conclusoes-periodo-ativo" aria-live="polite">
        {curto.format(dataLocal(intervalo.inicio))} – {curto.format(dataLocal(intervalo.fim))}
      </span>
      {aberto && (
        <div
          className="conclusoes-popover"
          id="conclusoes-calendario"
          role="group"
          aria-label="Calendário do período de conclusões"
        >
          <div className="conclusoes-calendario-topo">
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
          <div className="conclusoes-calendario-grade" role="group" aria-label="Escolher datas">
            {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((item) => (
              <span key={item}>{item}</span>
            ))}
            {celulas.map((numero, indice) =>
              numero > 0 && numero <= diasNoMes ? (
                (() => {
                  const data = diaIso(new Date(mes.getFullYear(), mes.getMonth(), numero))
                  return (
                    <button
                      key={data}
                      type="button"
                      aria-label={longo.format(dataLocal(data))}
                      aria-pressed={data === inicio || data === fim}
                      data-intervalo={data >= inicio && data <= fim}
                      onClick={() => escolher(data)}
                    >
                      {numero}
                    </button>
                  )
                })()
              ) : (
                <span key={`vazio-${indice}`} />
              ),
            )}
          </div>
          <div className="conclusoes-datas">
            <label>
              Início
              <input
                type="date"
                value={inicio}
                onChange={(evento) => definirInicio(evento.target.value)}
              />
            </label>
            <label>
              Fim
              <input
                type="date"
                value={fim}
                onChange={(evento) => definirFim(evento.target.value)}
              />
            </label>
          </div>
          {!valido && <p role="alert">Informe um início anterior ou igual ao fim.</p>}
          <div className="conclusoes-popover-acoes">
            <button type="button" onClick={() => aplicar({ tipo: '7' })}>
              Limpar
            </button>
            <button
              type="button"
              disabled={!valido}
              onClick={() => aplicar({ tipo: 'personalizado', inicio, fim })}
            >
              Aplicar
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
