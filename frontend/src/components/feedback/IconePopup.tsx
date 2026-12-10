import { Icone, type NomeIcone } from '../Icone'
import './IconePopup.css'

export function IconePopup({
  nome,
  aberto,
  hover = false,
}: {
  nome: NomeIcone
  aberto: boolean
  hover?: boolean
}) {
  return (
    <span
      className="t-icon-swap"
      data-hover={hover || undefined}
      data-state={aberto ? 'b' : 'a'}
      aria-hidden="true"
    >
      <span className="t-icon" data-icon="a">
        <Icone nome={nome} tamanho={18} />
      </span>
      <span className="t-icon" data-icon="b">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
        >
          <path d="m6 6 12 12M18 6 6 18" />
        </svg>
      </span>
    </span>
  )
}

export function IconeFecharPopup() {
  return (
    <svg
      className="icone-fechar-popup"
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
    >
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  )
}
