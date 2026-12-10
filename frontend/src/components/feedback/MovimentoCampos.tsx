import { useEffect } from 'react'
import './MovimentoCampos.css'

function reiniciarAnimacao(elemento: HTMLElement, classe: string) {
  elemento.classList.remove(classe)
  void elemento.offsetWidth
  elemento.classList.add(classe)
}

function campoValidavel(alvo: EventTarget | null) {
  if (
    alvo instanceof HTMLInputElement ||
    alvo instanceof HTMLSelectElement ||
    alvo instanceof HTMLTextAreaElement
  )
    return alvo
}

export function MovimentoCampos() {
  useEffect(() => {
    const movimentoReduzido = window.matchMedia?.('(prefers-reduced-motion: reduce)')

    function selecionar(evento: Event) {
      const campo = campoValidavel(evento.target)
      if (campo instanceof HTMLSelectElement && !movimentoReduzido?.matches) {
        reiniciarAnimacao(campo, 't-page-select')
      }
      corrigir(evento)
    }

    function invalidar(evento: Event) {
      const campo = campoValidavel(evento.target)
      if (!campo) return
      campo.classList.add('t-input', 'is-error')
      if (!movimentoReduzido?.matches) reiniciarAnimacao(campo, 'is-shaking')
    }

    function corrigir(evento: Event) {
      const campo = campoValidavel(evento.target)
      if (campo?.validity.valid) campo.classList.remove('is-error', 'is-shaking')
    }

    function concluir(evento: AnimationEvent) {
      if (!(evento.target instanceof HTMLElement)) return
      if (evento.animationName === 't-input-shake') evento.target.classList.remove('is-shaking')
      if (evento.animationName === 't-page-select-entrar')
        evento.target.classList.remove('t-page-select')
    }

    document.addEventListener('change', selecionar)
    document.addEventListener('invalid', invalidar, true)
    document.addEventListener('input', corrigir)
    document.addEventListener('animationend', concluir)
    return () => {
      document.removeEventListener('change', selecionar)
      document.removeEventListener('invalid', invalidar, true)
      document.removeEventListener('input', corrigir)
      document.removeEventListener('animationend', concluir)
    }
  }, [])

  return null
}
