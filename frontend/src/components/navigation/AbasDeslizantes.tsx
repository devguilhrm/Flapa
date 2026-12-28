import {
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import './AbasDeslizantes.css'

type Opcao = { valor: string; rotulo: ReactNode; id?: string; painel?: string; estado?: string }

function moverIndicador(barra: HTMLDivElement, indicador: HTMLSpanElement, animar: boolean) {
  const botao = barra.querySelector<HTMLButtonElement>('[data-ativo="true"]')
  if (!botao) return

  const transform = `translate(${botao.offsetLeft}px, ${botao.offsetTop}px)`
  const width = `${botao.offsetWidth}px`
  const height = `${botao.offsetHeight}px`
  const estilo = indicador.style
  if (estilo.transform === transform && estilo.width === width && estilo.height === height) return

  estilo.transition = animar && estilo.width ? '' : 'none'
  Object.assign(estilo, { transform, width, height })
  if (estilo.transition === 'none') {
    void indicador.offsetWidth
    estilo.transition = ''
  }
}

export function AbasDeslizantes({
  opcoes,
  valor,
  aoAlterar,
  rotulo,
  className = '',
  filtro = false,
  deslizar = false,
}: {
  opcoes: Opcao[]
  valor: string
  aoAlterar: (valor: string) => void
  rotulo: string
  className?: string
  filtro?: boolean
  deslizar?: boolean
}) {
  const barra = useRef<HTMLDivElement>(null)
  const indicador = useRef<HTMLSpanElement>(null)
  const inicioGesto = useRef<{
    id: number
    x: number
    y: number
    eixo?: 'horizontal' | 'vertical'
  } | null>(null)
  const ignorarClique = useRef(false)
  const [interagiu, definirInteragiu] = useState(false)

  function recolherArraste() {
    barra.current?.removeAttribute('data-arrastando')
    barra.current?.style.setProperty('--tabs-arraste', '0px')
  }

  function iniciarGesto(evento: PointerEvent<HTMLDivElement>) {
    ignorarClique.current = false
    if (!deslizar || evento.button !== 0 || evento.isPrimary === false) return
    if (inicioGesto.current) return
    definirInteragiu(true)
    inicioGesto.current = { id: evento.pointerId, x: evento.clientX, y: evento.clientY }
    const alvo = evento.target as Element
    alvo.setPointerCapture?.(evento.pointerId)
  }

  function acompanharGesto(evento: PointerEvent<HTMLDivElement>) {
    const inicio = inicioGesto.current
    if (!inicio || inicio.id !== evento.pointerId) return
    const dx = Math.abs(evento.clientX - inicio.x)
    const dy = Math.abs(evento.clientY - inicio.y)
    if (Math.max(dx, dy) < 10) return
    if (!inicio.eixo) {
      if (dx > dy * 1.5) inicio.eixo = 'horizontal'
      else if (dy > dx) inicio.eixo = 'vertical'
    }
    if (inicio.eixo !== 'horizontal') return
    const deslocamento = evento.clientX - inicio.x
    const atual = opcoes.findIndex((opcao) => opcao.valor === valor)
    const limite =
      (atual === 0 && deslocamento > 0) || (atual === opcoes.length - 1 && deslocamento < 0)
    const distancia = Math.min(28, Math.abs(deslocamento) * (limite ? 0.08 : 0.25))
    barra.current?.setAttribute('data-arrastando', 'true')
    barra.current?.style.setProperty('--tabs-arraste', `${Math.sign(deslocamento) * distancia}px`)
  }

  function finalizarGesto(evento: PointerEvent<HTMLDivElement>) {
    const inicio = inicioGesto.current
    if (!inicio || inicio.id !== evento.pointerId) return
    recolherArraste()
    inicioGesto.current = null
    if (!deslizar || inicio.eixo === 'vertical') return
    const dx = evento.clientX - inicio.x
    const dy = evento.clientY - inicio.y
    if (Math.abs(dx) < 48 || Math.abs(dx) <= Math.abs(dy) * 1.5) return
    ignorarClique.current = true
    const atual = opcoes.findIndex((opcao) => opcao.valor === valor)
    const proximo = atual + (dx < 0 ? 1 : -1)
    if (atual < 0 || proximo < 0 || proximo >= opcoes.length) return
    aoAlterar(opcoes[proximo].valor)
    if (barra.current?.contains(document.activeElement)) {
      barra.current
        .querySelectorAll<HTMLButtonElement>('button')
        [proximo]?.focus({ preventScroll: true })
    }
  }
  const estadoAtivo = opcoes.find((opcao) => opcao.valor === valor)?.estado
  useLayoutEffect(() => {
    if (barra.current && indicador.current) moverIndicador(barra.current, indicador.current, true)
  }, [valor, opcoes])

  useLayoutEffect(() => {
    const elemento = barra.current
    const pill = indicador.current
    if (!elemento || !pill || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => moverIndicador(elemento, pill, false))
    observer.observe(elemento)
    elemento.querySelectorAll('button').forEach((botao) => observer.observe(botao))
    return () => observer.disconnect()
  }, [opcoes.length])

  function teclado(evento: KeyboardEvent, indice: number) {
    const teclas = ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End']
    if (!teclas.includes(evento.key)) return
    definirInteragiu(true)
    evento.preventDefault()
    const proximo =
      evento.key === 'Home'
        ? 0
        : evento.key === 'End'
          ? opcoes.length - 1
          : (indice + (['ArrowRight', 'ArrowDown'].includes(evento.key) ? 1 : -1) + opcoes.length) %
            opcoes.length
    aoAlterar(opcoes[proximo].valor)
    barra.current?.querySelectorAll<HTMLButtonElement>('button')[proximo]?.focus()
  }

  return (
    <div
      className={`t-tabs ${className}`}
      role={filtro ? 'group' : 'tablist'}
      aria-label={rotulo}
      data-estado={estadoAtivo}
      ref={barra}
      data-deslizar={deslizar || undefined}
      onPointerDown={iniciarGesto}
      onPointerMove={acompanharGesto}
      onPointerUp={finalizarGesto}
      onLostPointerCapture={() => {
        inicioGesto.current = null
        recolherArraste()
      }}
      onPointerCancel={() => {
        inicioGesto.current = null
        recolherArraste()
      }}
      onClickCapture={(evento) => {
        if (ignorarClique.current && evento.detail !== 0) {
          evento.preventDefault()
          evento.stopPropagation()
          ignorarClique.current = false
        }
      }}
    >
      <span className="t-tabs-pill" aria-hidden="true" ref={indicador} />
      {deslizar && opcoes.length > 1 && !interagiu && (
        <span className="t-tabs-dica" aria-hidden="true">
          <span className="t-tabs-dica-setas">↔</span>
          {filtro
            ? 'Clique ou deslize para trocar de filtro'
            : 'Clique ou deslize para trocar de aba'}
        </span>
      )}
      {opcoes.map((opcao, indice) => (
        <button
          className="t-tab"
          type="button"
          key={opcao.valor}
          id={opcao.id}
          role={filtro ? undefined : 'tab'}
          aria-selected={filtro ? undefined : valor === opcao.valor}
          aria-pressed={filtro ? valor === opcao.valor : undefined}
          aria-controls={opcao.painel}
          data-ativo={valor === opcao.valor}
          data-estado={opcao.estado}
          tabIndex={filtro || valor === opcao.valor ? 0 : -1}
          onKeyDown={(evento) => teclado(evento, indice)}
          onClick={() => {
            definirInteragiu(true)
            aoAlterar(opcao.valor)
          }}
        >
          {opcao.rotulo}
        </button>
      ))}
    </div>
  )
}
