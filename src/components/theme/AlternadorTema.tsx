import { useTema } from '../../app/ThemeProvider'

export function AlternadorTema() {
  const { temaEscuro, definirTemaEscuro } = useTema()
  const acao = temaEscuro ? 'Ativar modo claro' : 'Ativar modo escuro'
  return (
    <button
      type="button"
      className="alternador-tema"
      onClick={() => definirTemaEscuro(!temaEscuro)}
      aria-label={acao}
      title={acao}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {temaEscuro ? (
          <path d="M20.8 13A9 9 0 0 1 11 3.2 9 9 0 1 0 20.8 13Z" />
        ) : (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5" />
          </>
        )}
      </svg>
      <span>{temaEscuro ? 'Escuro' : 'Claro'}</span>
    </button>
  )
}
