import { useEffect, useRef, useState } from 'react'

/** Mantém o dialog montado até a conclusão da saída visual. */
export function useFechamentoModal(aoFechar: () => void) {
  const [fechando, definirFechando] = useState(false)
  const temporizador = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(temporizador.current), [])

  function fechar() {
    if (temporizador.current !== undefined) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      aoFechar()
      return
    }
    definirFechando(true)
    temporizador.current = setTimeout(aoFechar, 300)
  }

  return { fechar, classeModal: `t-modal ${fechando ? 'is-closing' : 'is-open'}`, fechando }
}
