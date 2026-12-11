import { preferenciaTema, chaveTema as CHAVE_TEMA } from './composicao/tema'
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from 'react'

type ContextoTema = { temaEscuro: boolean; definirTemaEscuro: (ativado: boolean) => void }

const TemaContexto = createContext<ContextoTema | null>(null)

export function TemaProvider({ children }: { children: ReactNode }) {
  const [temaEscuro, definirTemaEscuroEstado] = useState(preferenciaTema.carregar)

  useLayoutEffect(() => {
    document.documentElement.dataset.tema = temaEscuro ? 'escuro' : 'claro'
  }, [temaEscuro])

  useEffect(() => {
    preferenciaTema.salvar(temaEscuro)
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
