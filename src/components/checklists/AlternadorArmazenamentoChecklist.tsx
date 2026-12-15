import { useEffect, useState } from 'react'
import { preferenciaModoChecklist } from '../../app/composicao/checklists'

const EVENTO_MODO_CHECKLIST = 'flapa:modo-checklist'

function lerModoLocal() {
  return preferenciaModoChecklist.carregar()
}

export function notificarModoChecklist(modoLocal: boolean) {
  window.dispatchEvent(new CustomEvent<boolean>(EVENTO_MODO_CHECKLIST, { detail: modoLocal }))
}

export function AlternadorArmazenamentoChecklist({ className = '' }: { className?: string }) {
  const [modoLocal, definirModoLocal] = useState(lerModoLocal)

  useEffect(() => {
    const atualizar = (evento: Event) => {
      if (evento instanceof StorageEvent) {
        definirModoLocal(lerModoLocal())
        return
      }
      definirModoLocal((evento as CustomEvent<boolean>).detail)
    }
    window.addEventListener('storage', atualizar)
    window.addEventListener(EVENTO_MODO_CHECKLIST, atualizar)
    return () => {
      window.removeEventListener('storage', atualizar)
      window.removeEventListener(EVENTO_MODO_CHECKLIST, atualizar)
    }
  }, [])

  function alternar() {
    const novoModoLocal = !modoLocal
    try {
      preferenciaModoChecklist.salvar(novoModoLocal)
    } catch {
      /* A alternância ainda vale durante esta sessão. */
    }
    definirModoLocal(novoModoLocal)
    notificarModoChecklist(novoModoLocal)
  }

  return (
    <button
      className={`alternador-armazenamento ${className}`}
      type="button"
      aria-pressed={!modoLocal}
      aria-label={`Alternar modo de armazenamento. Atual: ${modoLocal ? 'local' : 'API'}`}
      onClick={alternar}
    >
      <i className={`demo-dot${modoLocal ? '' : ' demo-dot-api'}`} aria-hidden="true" />
      <span>{modoLocal ? 'Armazenamento local' : 'Armazenamento via API'}</span>
    </button>
  )
}
