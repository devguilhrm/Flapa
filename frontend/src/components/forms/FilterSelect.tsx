import type { ReactNode } from 'react'
import './FilterSelect.css'

/** Campo de seleção usado nos filtros operacionais, com rótulo e opção de limpar. */
export function FilterSelect({
  label,
  value,
  options,
  emptyLabel,
  onChange,
}: {
  label: ReactNode
  value: string
  options: (string | { value: string; label: string })[]
  emptyLabel: string
  onChange: (value: string) => void
}) {
  return (
    <label className="filter-select-field">
      {label}
      <select
        className="filter-select"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{emptyLabel}</option>
        {options.map((option) => (
          <option
            key={typeof option === 'string' ? option : option.value}
            value={typeof option === 'string' ? option : option.value}
          >
            {typeof option === 'string' ? option : option.label}
          </option>
        ))}
      </select>
    </label>
  )
}
