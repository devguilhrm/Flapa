import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { Mantenedor } from '../../domain/dados'
import { AvatarTecnico } from './AvatarTecnico'

export function SugestoesHorario({
  horario,
  pessoas,
  aoAgendar,
}: {
  horario: string
  pessoas: Mantenedor[]
  aoAgendar: (pessoa: Mantenedor, gatilho: HTMLButtonElement) => void
}) {
  const id = useId()
  const [estado, definirEstado] = useState<'fechado' | 'aberto' | 'saindo'>('fechado')
  const aberto = estado === 'aberto'
  const gatilho = useRef<HTMLButtonElement>(null)
  const painel = useRef<HTMLDivElement>(null)
  const fechamento = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(fechamento.current), [])
  useEffect(() => {
    if (estado !== 'saindo') return
    const duracao = painel.current
      ? parseFloat(getComputedStyle(painel.current).getPropertyValue('--stack-close'))
      : 0
    const temporizador = window.setTimeout(() => definirEstado('fechado'), duracao || 250)
    return () => window.clearTimeout(temporizador)
  }, [estado])

  useLayoutEffect(() => {
    const elemento = painel.current
    const ancora = gatilho.current
    if (!aberto || !elemento || !ancora) return
    const caixa = ancora.getBoundingClientRect()
    const matriz = elemento.closest('.equipe-tela-cheia .equipe-matriz')
    const limite = matriz?.getBoundingClientRect()
    const cabecalho = matriz?.querySelector('thead')?.getBoundingClientRect().height ?? 0
    const abaixo = Math.min(window.innerHeight, limite?.bottom ?? Infinity) - caixa.bottom
    const acima = caixa.top - Math.max(0, (limite?.top ?? 0) + cabecalho)
    const abrirAcima = abaixo < elemento.scrollHeight && acima > abaixo
    elemento.dataset.acima = String(abrirAcima)
    elemento.style.setProperty(
      '--equipe-popup-altura',
      `${Math.max(60, (abrirAcima ? acima : abaixo) - 8)}px`,
    )
  }, [aberto])

  function abrir() {
    window.clearTimeout(fechamento.current)
    definirEstado('aberto')
  }

  function fechar() {
    window.clearTimeout(fechamento.current)
    const reduzido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    definirEstado((atual) => (atual === 'aberto' ? (reduzido ? 'fechado' : 'saindo') : atual))
  }

  return (
    <li
      className="equipe-sugestoes"
      data-aberto={aberto}
      onMouseEnter={() => window.clearTimeout(fechamento.current)}
      onMouseLeave={(evento) => {
        if (evento.currentTarget.contains(document.activeElement)) return
        fechamento.current = window.setTimeout(fechar, 140)
      }}
      onBlur={(evento) => {
        if (!evento.currentTarget.contains(evento.relatedTarget)) fechar()
      }}
      onKeyDown={(evento) => {
        if (evento.key !== 'Escape' || !aberto) return
        evento.preventDefault()
        evento.stopPropagation()
        gatilho.current?.focus({ preventScroll: true })
        fechar()
      }}
    >
      <button
        ref={gatilho}
        type="button"
        aria-label={`Profissionais disponíveis das ${horario}`}
        aria-expanded={aberto}
        aria-controls={aberto ? id : undefined}
        onMouseEnter={abrir}
        onFocus={abrir}
        onClick={abrir}
      >
        <span>{horario}</span>
        <span className="equipe-adicionar-icone" aria-hidden="true">
          +
        </span>
      </button>
      {estado !== 'fechado' && (
        <div
          ref={painel}
          id={id}
          className="equipe-popup"
          data-saindo={!aberto}
          role="region"
          aria-label="Sugestões de profissionais"
          aria-hidden={!aberto}
          inert={!aberto}
        >
          <strong>{horario} · mantenedores disponíveis</strong>
          {pessoas.length ? (
            <ul className="t-stack">
              {pessoas.map((pessoa, indice) => (
                <li className="t-stack-banner" data-depth={Math.min(indice, 3)} key={pessoa.id}>
                  <button
                    type="button"
                    className="equipe-profissional"
                    onClick={(evento) => {
                      definirEstado('fechado')
                      aoAgendar(pessoa, gatilho.current ?? evento.currentTarget)
                    }}
                  >
                    <AvatarTecnico identificador={`ordem:${pessoa.id}`} />
                    <span>
                      <b>{pessoa.nome}</b>
                      <small>{pessoa.especialidade}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p>Nenhum mantenedor livre no intervalo completo.</p>
          )}
        </div>
      )}
    </li>
  )
}
