import type { ReactNode } from 'react'

export function BotaoCampo({
  children,
  onClick,
  secundario = false,
  disabled = false,
}: {
  children: ReactNode
  onClick?: () => void
  secundario?: boolean
  disabled?: boolean
}) {
  return (
    <button
      className={`campo-botao ${secundario ? 'secundario' : 'primario'}`}
      type="button"
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  )
}
