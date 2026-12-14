import { useEffect, useRef, useState } from 'react'
import type { ImagemEvidencia } from '../../domain/evidencias'
export function useImagemEvidencia(consultar: (signal: AbortSignal) => Promise<ImagemEvidencia>) {
  const [url, definirUrl] = useState('')
  const [erro, definirErro] = useState('')
  const [carregando, definirCarregando] = useState(false)
  const consulta = useRef<AbortController | null>(null)
  const urlAtual = useRef('')
  useEffect(
    () => () => {
      consulta.current?.abort()
      if (urlAtual.current) URL.revokeObjectURL(urlAtual.current)
    },
    [],
  )
  async function carregar() {
    if (consulta.current && !consulta.current.signal.aborted) return
    const controller = new AbortController()
    consulta.current = controller
    definirCarregando(true)
    definirErro('')
    try {
      const imagem = await consultar(controller.signal)
      if (controller.signal.aborted) return
      if (urlAtual.current) URL.revokeObjectURL(urlAtual.current)
      urlAtual.current = URL.createObjectURL(new Blob([imagem.conteudo], { type: imagem.tipo }))
      definirUrl(urlAtual.current)
    } catch (falha) {
      if (!controller.signal.aborted)
        definirErro(
          falha instanceof Error ? falha.message : 'Não foi possível consultar a evidência.',
        )
    } finally {
      if (!controller.signal.aborted) definirCarregando(false)
      controller.abort()
    }
  }
  return { url, erro, carregando, carregar }
}
