import { useRef, type PointerEvent } from 'react'

const minimo = 72
const maximo = 128
const passo = 8

export function DivisorHorario({
  idGrade,
  largura,
  aoRedimensionar,
}: {
  idGrade: string
  largura: number
  aoRedimensionar: (largura: number) => void
}) {
  const arraste = useRef<{ ponteiro: number; x: number; largura: number } | null>(null)

  function redimensionar(valor: number) {
    aoRedimensionar(Math.round(Math.max(minimo, Math.min(maximo, valor))))
  }

  function acompanharPonteiro(evento: PointerEvent<HTMLDivElement>) {
    const inicio = arraste.current
    if (inicio?.ponteiro === evento.pointerId)
      redimensionar(inicio.largura + evento.clientX - inicio.x)
  }

  return (
    <div
      className="equipe-divisor-horario"
      role="separator"
      tabIndex={0}
      aria-label="Largura da coluna de horários"
      aria-orientation="vertical"
      aria-controls={idGrade}
      aria-valuemin={minimo}
      aria-valuemax={maximo}
      aria-valuenow={largura}
      aria-valuetext={`${largura} pixels`}
      title="Arraste ou use as setas para ajustar a coluna de horários"
      onPointerDown={(evento) => {
        if (evento.button !== 0) return
        arraste.current = { ponteiro: evento.pointerId, x: evento.clientX, largura }
        evento.currentTarget.setPointerCapture(evento.pointerId)
      }}
      onPointerMove={acompanharPonteiro}
      onPointerUp={acompanharPonteiro}
      onLostPointerCapture={() => {
        arraste.current = null
      }}
      onKeyDown={(evento) => {
        switch (evento.key) {
          case 'ArrowLeft':
            redimensionar(largura - passo)
            break
          case 'ArrowRight':
            redimensionar(largura + passo)
            break
          case 'Home':
            redimensionar(minimo)
            break
          case 'End':
            redimensionar(maximo)
            break
          default:
            return
        }
        evento.preventDefault()
      }}
    />
  )
}
