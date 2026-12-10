import { useEffect, useState } from 'react'

const pausaInicial = 0
const duracaoContagem = 550

export function useContagemResumo() {
  const [progresso, definirProgresso] = useState(() =>
    !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0,
  )

  useEffect(() => {
    const preferencia = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!preferencia || preferencia.matches) return

    const inicio = performance.now()
    let quadro = 0

    function avancar(agora: number) {
      const valor = Math.min(1, Math.max(0, (agora - inicio - pausaInicial) / duracaoContagem))
      definirProgresso(1 - (1 - valor) ** 3)
      if (valor < 1) quadro = requestAnimationFrame(avancar)
    }

    function reduzirMovimento(evento: MediaQueryListEvent) {
      if (!evento.matches) return
      cancelAnimationFrame(quadro)
      definirProgresso(1)
    }

    quadro = requestAnimationFrame(avancar)
    preferencia.addEventListener('change', reduzirMovimento)
    return () => {
      cancelAnimationFrame(quadro)
      preferencia.removeEventListener('change', reduzirMovimento)
    }
  }, [])

  return progresso
}
