import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import {
  useEffect,
  useLayoutEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type PointerEvent,
  type Ref,
} from 'react'
import '../styles/checklist-painel.css'

type Props = {
  controle?: Ref<ControlePainelRespostas>
  id: string
  direcao: -1 | 1
  podeVoltar: boolean
  podeAvancar: boolean
  navegar: (direcao: -1 | 1) => void
  children: ReactNode
}

export type ControlePainelRespostas = {
  trocar: (direcao: -1 | 1, concluir?: () => void) => void
}

/** Panel reveal horizontal; captura e retorno elástico seguem a interação de SwipeRow. */
export function PainelRespostas(props: Props) {
  const viewport = useRef<HTMLDivElement>(null)
  const gesto = useRef<{ id: number; x: number; y: number; arrastando: boolean } | null>(null)
  const anterior = useRef(props.id)
  const sequencia = useRef(0)
  const ocupado = useRef(false)
  const suprimirClique = useRef(false)
  const animacoes = useRef<{ stop: () => void; then: (concluir: VoidFunction) => Promise<void> }[]>(
    [],
  )
  const [fase, definirFase] = useState('idle')
  const [deslocamento, definirDeslocamento] = useState(0)
  const reduzir = useReducedMotion()
  const x = useMotionValue(0)
  const opacidade = useMotionValue(1)
  const desfoque = useMotionValue(0)
  const filtro = useTransform(desfoque, (valor) => `blur(${valor}px)`)

  function parar() {
    sequencia.current += 1
    animacoes.current.forEach((animacao) => animacao.stop())
    animacoes.current = []
  }

  function tokens() {
    const estilo = viewport.current ? getComputedStyle(viewport.current) : null
    const numero = (nome: string, padrao: number) => {
      const valor = parseFloat(estilo?.getPropertyValue(nome) ?? '')
      return Number.isFinite(valor) ? valor : padrao
    }
    return {
      abrir: numero('--panel-open-dur', 260) / 1000,
      fechar: numero('--panel-close-dur', 180) / 1000,
      distancia: numero('--panel-translate-x', 56),
      blur: numero('--panel-blur', 0),
      ease: (estilo
        ?.getPropertyValue('--panel-ease')
        .match(/[\d.]+/g)
        ?.map(Number) ?? [0.22, 1, 0.36, 1]) as [number, number, number, number],
    }
  }

  function revelar() {
    parar()
    if (reduzir) {
      x.set(0)
      opacidade.set(1)
      desfoque.set(0)
      ocupado.current = false
      definirFase('idle')
      return
    }
    const valores = tokens()
    const etapa = sequencia.current
    ocupado.current = true
    definirFase('entering')
    const transicao = { duration: valores.abrir, ease: valores.ease }
    animacoes.current = [
      animate(x, 0, transicao),
      animate(opacidade, 1, transicao),
      animate(desfoque, 0, transicao),
    ]
    void Promise.all(animacoes.current).then(() => {
      if (sequencia.current !== etapa) return
      ocupado.current = false
      definirFase('idle')
    })
  }

  useLayoutEffect(() => {
    if (anterior.current === props.id) return
    anterior.current = props.id
    gesto.current = null
    definirDeslocamento(0)
    const valores = tokens()
    x.set(reduzir ? 0 : props.direcao * valores.distancia)
    opacidade.set(reduzir ? 1 : 0)
    desfoque.set(reduzir ? 0 : valores.blur)
    revelar()
  }, [props.id, props.direcao, reduzir])

  useEffect(() => () => parar(), [])

  function retornar() {
    parar()
    definirDeslocamento(0)
    ocupado.current = false
    definirFase('idle')
    if (reduzir) x.set(0)
    else animacoes.current = [animate(x, 0, { type: 'spring', duration: 0.32, bounce: 0.08 })]
  }

  function trocar(direcao: -1 | 1, concluir = () => props.navegar(direcao)) {
    if (ocupado.current) return
    if (direcao === 1 ? !props.podeAvancar : !props.podeVoltar) {
      retornar()
      return
    }
    parar()
    ocupado.current = true
    definirFase('exiting')
    if (reduzir) {
      concluir()
      return
    }
    const valores = tokens()
    const etapa = sequencia.current
    const largura = viewport.current?.getBoundingClientRect().width || 320
    const transicao = { duration: valores.fechar, ease: valores.ease }
    animacoes.current = [
      animate(x, -direcao * Math.min(largura, Math.abs(x.get()) + valores.distancia), transicao),
      animate(opacidade, 0, transicao),
      animate(desfoque, valores.blur, transicao),
    ]
    void Promise.all(animacoes.current).then(() => {
      if (sequencia.current === etapa) concluir()
    })
  }

  useImperativeHandle(props.controle, () => ({ trocar }))

  function cancelar() {
    const atual = gesto.current
    gesto.current = null
    if (atual?.arrastando) retornar()
  }

  function mover(evento: PointerEvent<HTMLDivElement>) {
    const atual = gesto.current
    if (!atual || atual.id !== evento.pointerId) return
    const dx = evento.clientX - atual.x
    const dy = evento.clientY - atual.y
    if (!atual.arrastando) {
      if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) {
        gesto.current = null
        return
      }
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.3) return
      atual.arrastando = true
      suprimirClique.current = true
      definirFase('dragging')
      evento.currentTarget.setPointerCapture?.(evento.pointerId)
    }
    evento.preventDefault()
    const limite = dx < 0 ? !props.podeAvancar : !props.podeVoltar
    const largura = viewport.current?.getBoundingClientRect().width || 320
    definirDeslocamento(dx)
    // Resistência progressiva evita um corte brusco nas bordas e deslocamentos excessivos.
    const distancia = Math.abs(dx)
    const resistencia = limite ? 32 : largura * 0.65
    if (!reduzir) x.set(Math.sign(dx) * resistencia * (1 - Math.exp(-distancia / resistencia)))
  }

  const avancando = deslocamento < 0
  const noLimite = avancando ? !props.podeAvancar : !props.podeVoltar
  const dica =
    fase === 'dragging'
      ? noLimite
        ? avancando
          ? 'Você está na última pergunta'
          : 'Você está na primeira pergunta'
        : `${Math.abs(deslocamento) >= 60 ? 'Solte' : 'Continue arrastando'} para ${avancando ? 'avançar' : 'voltar'}`
      : props.podeAvancar
        ? props.podeVoltar
          ? 'Arraste para trocar de pergunta'
          : 'Arraste para a próxima pergunta'
        : props.podeVoltar
          ? 'Arraste para a pergunta anterior'
          : 'Todas as perguntas neste painel'

  return (
    <div
      className="check-panel-viewport"
      ref={viewport}
      data-phase={fase}
      data-ready={fase === 'dragging' && !noLimite && Math.abs(deslocamento) >= 60}
      onPointerDown={(evento) => {
        if (evento.isPrimary === false) {
          cancelar()
          return
        }
        if (ocupado.current || evento.button !== 0 || gesto.current) return
        suprimirClique.current = false
        if (
          evento.target instanceof Element &&
          evento.target.closest('input, textarea, select, button, a, [contenteditable="true"]')
        )
          return
        parar()
        gesto.current = {
          id: evento.pointerId,
          x: evento.clientX,
          y: evento.clientY,
          arrastando: false,
        }
      }}
      onPointerMove={mover}
      onPointerUp={(evento) => {
        const atual = gesto.current
        if (!atual || atual.id !== evento.pointerId) return
        gesto.current = null
        if (evento.currentTarget.hasPointerCapture?.(evento.pointerId))
          evento.currentTarget.releasePointerCapture(evento.pointerId)
        if (!atual.arrastando) return
        const dx = evento.clientX - atual.x
        if (Math.abs(dx) >= 60) trocar(dx < 0 ? 1 : -1)
        else retornar()
      }}
      onPointerCancel={cancelar}
      onLostPointerCapture={(evento) => {
        // O toque começa com captura implícita no filho; transferi-la não cancela o arrasto.
        if (evento.target === evento.currentTarget) cancelar()
      }}
      onDragStart={(evento) => evento.preventDefault()}
      onClickCapture={(evento) => {
        if (!suprimirClique.current || evento.detail === 0) return
        evento.preventDefault()
        evento.stopPropagation()
        suprimirClique.current = false
      }}
    >
      <div className="check-panel-gesture" aria-hidden="true">
        <span className="check-panel-gesture-arrow">{props.podeVoltar ? '‹' : ''}</span>
        <span>{dica}</span>
        <span className="check-panel-gesture-arrow">{props.podeAvancar ? '›' : ''}</span>
      </div>
      <motion.div
        className="t-panel-slide check-answer-panel"
        style={{ x, opacity: opacidade, filter: filtro }}
        inert={fase === 'exiting' || fase === 'entering' ? true : undefined}
      >
        {props.children}
      </motion.div>
    </div>
  )
}
