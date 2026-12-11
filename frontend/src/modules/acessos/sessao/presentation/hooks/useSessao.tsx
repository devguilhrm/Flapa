import {
  Fragment,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { Identidade } from '../../domain/sessao'

type OperacoesSessao = {
  consultar: () => Identidade | null | Promise<Identidade | null>
  entrar: (email: string, senha: string) => Identidade | Promise<Identidade>
  sair: () => void
}

type Estado = 'carregando' | 'autenticado' | 'anonimo' | 'erro'
type ContextoSessao = {
  estado: Estado
  usuario: Identidade | null
  recarregar: () => Promise<void>
  entrar: (email: string, senha: string) => Promise<void>
  sair: () => Promise<void>
}

const Contexto = createContext<ContextoSessao | null>(null)

export function SessaoProvider({
  children,
  operacoes,
}: {
  children: ReactNode
  operacoes: OperacoesSessao
}) {
  const [estado, definirEstado] = useState<Estado>('carregando')
  const [usuario, definirUsuario] = useState<Identidade | null>(null)
  const operacaoAtual = useRef(0)

  const recarregar = useCallback(async () => {
    const operacao = ++operacaoAtual.current
    definirEstado('carregando')
    definirUsuario(null)
    try {
      const identidade = await operacoes.consultar()
      if (operacao !== operacaoAtual.current) return
      definirUsuario(identidade)
      definirEstado(identidade ? 'autenticado' : 'anonimo')
    } catch (erro) {
      if (operacao !== operacaoAtual.current) return
      definirUsuario(null)
      definirEstado('erro')
    }
  }, [operacoes])

  useEffect(() => {
    void recarregar()
    return () => {
      operacaoAtual.current++
    }
  }, [recarregar])

  async function entrar(email: string, senha: string) {
    const operacao = ++operacaoAtual.current
    const identidade = await operacoes.entrar(email, senha)
    if (operacao !== operacaoAtual.current) return
    definirUsuario(identidade)
    definirEstado('autenticado')
  }

  async function sair() {
    operacaoAtual.current++
    operacoes.sair()
    definirUsuario(null)
    definirEstado('anonimo')
  }

  return (
    <Contexto.Provider value={{ estado, usuario, recarregar, entrar, sair }}>
      <Fragment key={`${usuario?.id ?? 'anonimo'}:${usuario?.frenteId ?? ''}`}>{children}</Fragment>
    </Contexto.Provider>
  )
}

export function useSessao() {
  const contexto = useContext(Contexto)
  if (!contexto) throw new Error('SessaoProvider ausente.')
  return contexto
}
