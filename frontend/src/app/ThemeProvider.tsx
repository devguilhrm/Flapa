import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from 'react'

const CHAVE_TEMA = 'flapa-tema-escuro'

type ContextoTema = { temaEscuro: boolean; definirTemaEscuro: (ativado: boolean) => void }

const TemaContexto = createContext<ContextoTema | null>(null)

function carregarTemaEscuro() {
  try {
    return localStorage.getItem(CHAVE_TEMA) === 'true'
  } catch {
    return false
  }
}

export function TemaProvider({ children }: { children: ReactNode }) {
  const [temaEscuro, definirTemaEscuroEstado] = useState(carregarTemaEscuro)

  useLayoutEffect(() => {
    document.documentElement.dataset.tema = temaEscuro ? 'escuro' : 'claro'
  }, [temaEscuro])

  useEffect(() => {
    try {
      localStorage.setItem(CHAVE_TEMA, String(temaEscuro))
    } catch {
      // O tema continua funcionando durante a sessão mesmo se o navegador bloquear armazenamento.
    }
  }, [temaEscuro])

  useEffect(() => {
    const acompanharTema = (evento: StorageEvent) => {
      if (evento.key === CHAVE_TEMA || evento.key === null)
        definirTemaEscuroEstado(evento.newValue === 'true')
    }
    window.addEventListener('storage', acompanharTema)
    return () => window.removeEventListener('storage', acompanharTema)
  }, [])

  return (
    <TemaContexto.Provider value={{ temaEscuro, definirTemaEscuro: definirTemaEscuroEstado }}>
      {children}
    </TemaContexto.Provider>
  )
}

export function useTema() {
  const contexto = useContext(TemaContexto)
  if (!contexto) throw new Error('useTema precisa ser usado dentro de TemaProvider.')
  return contexto
}
