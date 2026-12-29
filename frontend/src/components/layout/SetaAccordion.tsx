import './Recolhivel.css'

export function SetaAccordion({ aberta }: { aberta: boolean }) {
  return (
    <span className="t-acc-chevron" data-aberto={aberta} aria-hidden="true">
      <svg
        width="18"
        height="18"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 6.5L8 10.5L12 6.5" />
      </svg>
    </span>
  )
}
