import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Identidade } from '../../domain/sessao'

type OperacoesSessao = {
  consultar: () => Identidade | null
  entrar: (email: string, senha: string) => Identidade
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

  const recarregar = useCallback(async () => {
    definirEstado('carregando')
    try {
      const identidade = operacoes.consultar()
      definirUsuario(identidade)
      definirEstado(identidade ? 'autenticado' : 'anonimo')
    } catch (erro) {
      definirUsuario(null)
      definirEstado('erro')
    }
  }, [operacoes])

  useEffect(() => {
    void recarregar()
  }, [recarregar])

  async function entrar(email: string, senha: string) {
    const identidade = operacoes.entrar(email, senha)
    definirUsuario(identidade)
    definirEstado('autenticado')
  }

  async function sair() {
    operacoes.sair()
    definirUsuario(null)
    definirEstado('anonimo')
  }

  return (
    <Contexto.Provider value={{ estado, usuario, recarregar, entrar, sair }}>
      {children}
    </Contexto.Provider>
  )
}

export function useSessao() {
  const contexto = useContext(Contexto)
  if (!contexto) throw new Error('SessaoProvider ausente.')
  return contexto
}
