import './SuccessCheck.css'

export function SuccessCheck({ tamanho = 24 }: { tamanho?: number }) {
  return (
    <span className="t-success-check" data-state="in" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        width={tamanho}
        height={tamanho}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 12l4 4L19 6" />
      </svg>
    </span>
  )
}
