import { useEffect, useRef, useState } from 'react'
import { agendaCentral } from '../../../../../app/composicao/agenda'
import type { Agendamento } from '../../domain/dados'

export function useDocumentoProgramacao(item: Agendamento) {
  const [url, definirUrl] = useState('')
  const [erro, definirErro] = useState('')
  const [carregando, definirCarregando] = useState(false)
  const consulta = useRef<AbortController | null>(null)
  const documentoUrl = useRef('')

  useEffect(
    () => () => {
      consulta.current?.abort()
      if (documentoUrl.current) URL.revokeObjectURL(documentoUrl.current)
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
      const bytes = await agendaCentral.documento(item, controller.signal)
      if (controller.signal.aborted) return
      if (documentoUrl.current) URL.revokeObjectURL(documentoUrl.current)
      documentoUrl.current = URL.createObjectURL(
        new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
      )
      definirUrl(documentoUrl.current)
    } catch (falha) {
      if (!controller.signal.aborted)
        definirErro(falha instanceof Error ? falha.message : 'Não foi possível consultar o PDF.')
    } finally {
      if (!controller.signal.aborted) definirCarregando(false)
      controller.abort()
    }
  }
  return { url, erro, carregando, carregar }
}
