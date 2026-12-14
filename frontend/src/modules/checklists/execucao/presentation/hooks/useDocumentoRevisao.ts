import { useEffect, useRef, useState } from 'react'
import { consultarDocumentoRevisao } from '../../../../../app/composicao/revisoes-checklist'
import type { RevisaoInspecao } from '../../domain/revisoes'
export function useDocumentoRevisao(revisao: RevisaoInspecao) {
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
      const recebido = await consultarDocumentoRevisao(revisao, controller.signal)
      if (controller.signal.aborted) return
      if (urlAtual.current) URL.revokeObjectURL(urlAtual.current)
      urlAtual.current = URL.createObjectURL(
        new Blob([new Uint8Array(recebido.bytes)], { type: 'application/pdf' }),
      )
      definirUrl(urlAtual.current)
    } catch (falha) {
      if (!controller.signal.aborted)
        definirErro(
          falha instanceof Error ? falha.message : 'Não foi possível consultar este documento.',
        )
    } finally {
      if (!controller.signal.aborted) definirCarregando(false)
      controller.abort()
    }
  }
  return { url, erro, carregando, carregar }
}
