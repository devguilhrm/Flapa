import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Icone } from '../../../../../components/Icone'
import { SetaAccordion } from '../../../../../components/layout/SetaAccordion'
import type { Equipamento } from '../../../../equipamentos/api/domain'
import '../styles/checklist-seletor.css'

type Props = {
  equipamentos: Equipamento[]
  valor: string
  desabilitado: boolean
  aoSelecionar: (id: string) => void
}

export function SeletorEquipamento({ equipamentos, valor, desabilitado, aoSelecionar }: Props) {
  const id = useId()
  const raiz = useRef<HTMLDivElement>(null)
  const [aberto, definirAberto] = useState(false)
  const [indiceAtivo, definirIndiceAtivo] = useState(0)
  const digitacao = useRef({ texto: '', instante: 0 })
  const selecionado = equipamentos.find((item) => item.id === valor)

  useEffect(() => {
    function fecharFora(evento: PointerEvent) {
      if (!raiz.current?.contains(evento.target as Node)) definirAberto(false)
    }
    document.addEventListener('pointerdown', fecharFora)
    return () => document.removeEventListener('pointerdown', fecharFora)
  }, [])

  useEffect(() => {
    if (aberto)
      raiz.current
        ?.querySelectorAll('[role="option"]')
        [indiceAtivo]?.scrollIntoView?.({ block: 'nearest' })
  }, [aberto, indiceAtivo])

  function abrir() {
    definirIndiceAtivo(
      Math.max(
        0,
        equipamentos.findIndex((item) => item.id === valor),
      ),
    )
    definirAberto(true)
  }

  function escolher(indice: number) {
    const equipamento = equipamentos[indice]
    if (equipamento) aoSelecionar(equipamento.id)
    definirAberto(false)
  }

  function teclado(evento: KeyboardEvent<HTMLButtonElement>) {
    const tecla = evento.key
    if (tecla === 'Tab' || tecla === 'Escape') {
      definirAberto(false)
      if (tecla === 'Escape') evento.preventDefault()
      return
    }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' '].includes(tecla)) {
      evento.preventDefault()
      if (!aberto) {
        abrir()
        return
      }
      if (tecla === 'Enter' || tecla === ' ') {
        escolher(indiceAtivo)
        return
      }
      const proximo =
        tecla === 'Home'
          ? 0
          : tecla === 'End'
            ? equipamentos.length - 1
            : (indiceAtivo + (tecla === 'ArrowDown' ? 1 : -1) + equipamentos.length) %
              equipamentos.length
      definirIndiceAtivo(proximo)
      return
    }
    if (tecla.length === 1 && !evento.ctrlKey && !evento.metaKey && !evento.altKey) {
      evento.preventDefault()
      const agora = Date.now()
      const texto =
        agora - digitacao.current.instante < 700 ? digitacao.current.texto + tecla : tecla
      digitacao.current = { texto, instante: agora }
      const indice = equipamentos.findIndex((item) =>
        `${item.frota} ${item.fabricante} ${item.modelo}`
          .toLocaleLowerCase('pt-BR')
          .startsWith(texto.toLocaleLowerCase('pt-BR')),
      )
      if (!aberto) abrir()
      if (indice >= 0) definirIndiceAtivo(indice)
    }
  }

  return (
    <div
      className="check-equipment-select t-acc"
      ref={raiz}
      data-aberto={aberto}
      data-open={aberto}
      onBlur={(evento) => {
        if (!evento.currentTarget.contains(evento.relatedTarget)) definirAberto(false)
      }}
    >
      <span id={`${id}-rotulo`} className="check-select-caption">
        Equipamento
      </span>
      <button
        type="button"
        className="check-select-trigger"
        role="combobox"
        aria-labelledby={`${id}-rotulo`}
        aria-haspopup="listbox"
        aria-expanded={aberto}
        aria-controls={`${id}-lista`}
        aria-activedescendant={aberto ? `${id}-opcao-${indiceAtivo}` : undefined}
        disabled={desabilitado || !equipamentos.length}
        onKeyDown={teclado}
        onClick={() => (aberto ? definirAberto(false) : abrir())}
      >
        <span className="check-select-value">
          <strong>{selecionado?.frota ?? 'Selecione um equipamento'}</strong>
          {selecionado && (
            <span>
              {selecionado.fabricante} {selecionado.modelo}
            </span>
          )}
        </span>
        <SetaAccordion aberta={aberto} />
      </button>
      <div className="t-acc-panel check-select-panel" inert={!aberto} aria-hidden={!aberto}>
        <div className="t-acc-panel-inner">
          <ul
            id={`${id}-lista`}
            role="listbox"
            aria-labelledby={`${id}-rotulo`}
            className="check-select-options"
            data-aberto={aberto}
            aria-hidden={!aberto}
            inert={!aberto}
          >
            {equipamentos.map((item, indice) => (
              <li
                key={item.id}
                id={`${id}-opcao-${indice}`}
                role="option"
                aria-selected={item.id === valor}
                data-ativo={indiceAtivo === indice}
                onPointerDown={(evento) => evento.preventDefault()}
                onPointerMove={() => definirIndiceAtivo(indice)}
                onClick={() => escolher(indice)}
              >
                <Icone nome="equipamentos" tamanho={18} />
                <span>
                  <strong>{item.frota}</strong>
                  <span>
                    {item.fabricante} {item.modelo}
                  </span>
                </span>
                {item.id === valor && <Icone nome="checklist" tamanho={17} />}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
