import { useEffect, useId, useRef, useState } from 'react'
import { SetaAccordion } from '../layout/SetaAccordion'
import './AccordionSelect.css'

export function AccordionSelect({
  label,
  emptyLabel,
  value,
  options,
  onChange,
  searchable = false,
}: {
  label: string
  emptyLabel: string
  value: string
  options: string[]
  onChange: (value: string) => void
  searchable?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [query, setQuery] = useState('')
  const searchInput = useRef<HTMLInputElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const search = useRef({ text: '', time: 0 })
  const id = useId()
  const normalize = (text: string) =>
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('pt-BR')
  const filtered = searchable
    ? options.filter((item) => normalize(item).includes(normalize(query.trim())))
    : options
  const values = ['', ...filtered]
  const optionLabel = (item: string) => item || emptyLabel
  function show() {
    setQuery('')
    setActive(Math.max(0, ['', ...options].indexOf(value)))
    setOpen(true)
  }
  function choose(item: string) {
    onChange(item)
    setOpen(false)
    trigger.current?.focus()
  }
  useEffect(() => {
    if (!open) return
    if (searchable) searchInput.current?.focus()
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open, searchable])
  useEffect(() => {
    if (open) document.getElementById(`${id}-${active}`)?.scrollIntoView?.({ block: 'nearest' })
  }, [active, open, id])
  return (
    <div
      className="t-acc t-accordion-select"
      data-open={String(open)}
      ref={root}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
    >
      <button
        ref={trigger}
        className="t-acc-head"
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        aria-activedescendant={open && !searchable ? `${id}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(event) => {
          if (event.key === 'Tab') {
            setOpen(false)
            return
          }
          if (event.key === 'Escape') {
            event.preventDefault()
            setOpen(false)
            return
          }
          if (['Enter', ' '].includes(event.key)) {
            event.preventDefault()
            if (open) choose(values[active])
            else show()
          } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
            event.preventDefault()
            if (!open) show()
            else
              setActive(
                event.key === 'Home'
                  ? 0
                  : event.key === 'End'
                    ? values.length - 1
                    : Math.max(
                        0,
                        Math.min(values.length - 1, active + (event.key === 'ArrowDown' ? 1 : -1)),
                      ),
              )
          } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
            event.preventDefault()
            const text =
              (event.timeStamp - search.current.time < 700 ? search.current.text : '') + event.key
            search.current = { text, time: event.timeStamp }
            const index = values.findIndex((item) =>
              optionLabel(item)
                .toLocaleLowerCase('pt-BR')
                .startsWith(text.toLocaleLowerCase('pt-BR')),
            )
            if (index >= 0) {
              setOpen(true)
              setActive(index)
            }
          }
        }}
      >
        <span>{optionLabel(value)}</span>
        <SetaAccordion aberta={open} />
      </button>
      <div className="t-acc-panel" inert={!open} aria-hidden={!open}>
        <div className="t-acc-panel-inner">
          {searchable && (
            <div className="t-accordion-search">
              <input
                ref={searchInput}
                type="search"
                disabled={!open}
                aria-label={`Pesquisar ${label.toLocaleLowerCase('pt-BR')}`}
                placeholder={`Pesquisar ${label.toLocaleLowerCase('pt-BR')}...`}
                aria-controls={id}
                aria-activedescendant={open ? `${id}-${active}` : undefined}
                value={query}
                onChange={(event) => {
                  const text = event.target.value
                  setQuery(text)
                  setActive(
                    options.some((item) => normalize(item).includes(normalize(text.trim())))
                      ? 1
                      : 0,
                  )
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    event.preventDefault()
                    setOpen(false)
                    trigger.current?.focus()
                  } else if (event.key === 'Enter') {
                    event.preventDefault()
                    choose(values[active])
                  } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                    event.preventDefault()
                    setActive(
                      Math.max(
                        0,
                        Math.min(values.length - 1, active + (event.key === 'ArrowDown' ? 1 : -1)),
                      ),
                    )
                  }
                }}
              />
              {query.trim() && !filtered.length && <p role="status">Nenhuma opção encontrada.</p>}
            </div>
          )}
          <div className="t-accordion-options" id={id} role="listbox" aria-label={label}>
            {values.map((item, index) => (
              <div
                key={item}
                id={`${id}-${index}`}
                role="option"
                aria-selected={item === value}
                data-active={index === active}
                onPointerMove={() => setActive(index)}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => choose(item)}
              >
                <span>{optionLabel(item)}</span>
                <span aria-hidden="true">{item === value ? '✓' : ''}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
