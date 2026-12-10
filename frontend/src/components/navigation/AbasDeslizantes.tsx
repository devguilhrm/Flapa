import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'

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
}: {
  opcoes: Opcao[]
  valor: string
  aoAlterar: (valor: string) => void
  rotulo: string
  className?: string
  filtro?: boolean
}) {
  const barra = useRef<HTMLDivElement>(null)
  const indicador = useRef<HTMLSpanElement>(null)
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
    >
      <span className="t-tabs-pill" aria-hidden="true" ref={indicador} />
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
          onClick={() => aoAlterar(opcao.valor)}
        >
          {opcao.rotulo}
        </button>
      ))}
    </div>
  )
}
