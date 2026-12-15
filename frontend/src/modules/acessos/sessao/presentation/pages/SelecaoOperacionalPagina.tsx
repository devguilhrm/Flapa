import { useEffect, useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { sessaoOperacional } from '../../../../../app/composicao/sessao'
import { destinoInicial } from '../../../../../app/navigation'
import { ErroApi } from '../../../../../lib/erro-api'
import type { UsuarioOperacional } from '../../domain/operacional'
import { useSessao } from '../hooks/useSessao'
import '../styles/LoginPagina.css'

export function SelecaoOperacionalPagina() {
  const { usuario, entrar } = useSessao()
  const [usuarios, definirUsuarios] = useState<UsuarioOperacional[]>([])
  const [usuarioId, definirUsuario] = useState('')
  const [frenteId, definirFrente] = useState('')
  const [erro, definirErro] = useState('')
  const [carregando, definirCarregando] = useState(true)
  const [enviando, definirEnviando] = useState(false)
  const [tentativa, definirTentativa] = useState(0)
  useEffect(() => {
    let atual = true
    definirCarregando(true)
    definirErro('')
    sessaoOperacional
      .listar()
      .then((itens) => {
        if (atual) definirUsuarios(itens)
      })
      .catch((falha: unknown) => {
        if (atual) {
          definirUsuarios([])
          definirErro(
            falha instanceof ErroApi
              ? falha.message
              : 'Não foi possível consultar os usuários. Tente novamente.',
          )
        }
      })
      .finally(() => {
        if (atual) definirCarregando(false)
      })
    return () => {
      atual = false
    }
  }, [tentativa])
  if (usuario) return <Navigate to={destinoInicial(usuario.perfil)} replace />
  const frentes = usuarios.find((item) => item.id === usuarioId)?.workFronts ?? []
  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    definirEnviando(true)
    definirErro('')
    try {
      await entrar(usuarioId, frenteId)
    } catch (falha) {
      definirErro(falha instanceof Error ? falha.message : 'Não foi possível selecionar o usuário.')
    } finally {
      definirEnviando(false)
    }
  }
  return (
    <main className="login-pagina">
      <section className="login-conteudo">
        <div className="login-cartao">
          <h1>Selecionar usuário operacional</h1>
          <p>Ambiente MVP sem autenticação. Selecione o responsável e a frente desta operação.</p>
          {carregando ? (
            <p role="status">Consultando usuários…</p>
          ) : (
            <>
              {erro && (
                <p role="alert">
                  {erro}{' '}
                  <button type="button" onClick={() => definirTentativa((valor) => valor + 1)}>
                    Tentar novamente
                  </button>
                </p>
              )}
              {!erro && !usuarios.length && (
                <p>Nenhum usuário ativo cadastrado. Prepare o diretório operacional no backend.</p>
              )}
              <form className="login-formulario" onSubmit={enviar}>
                <label htmlFor="ator-operacional">Usuário</label>
                <select
                  id="ator-operacional"
                  value={usuarioId}
                  required
                  disabled={enviando}
                  onChange={(evento) => {
                    definirUsuario(evento.target.value)
                    definirFrente('')
                  }}
                >
                  <option value="">Selecione</option>
                  {usuarios.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} · {item.role}
                    </option>
                  ))}
                </select>
                <label htmlFor="frente-operacional">Frente</label>
                <select
                  id="frente-operacional"
                  value={frenteId}
                  required
                  disabled={!usuarioId || enviando}
                  onChange={(evento) => definirFrente(evento.target.value)}
                >
                  <option value="">Selecione</option>
                  {frentes.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.code} · {item.name}
                    </option>
                  ))}
                </select>
                {usuarioId && !frentes.length && <p>Este usuário não possui frente vinculada.</p>}
                <button
                  className="login-entrar"
                  disabled={!usuarioId || !frenteId || enviando}
                  type="submit"
                >
                  {enviando ? 'Selecionando…' : 'Continuar'}
                </button>
              </form>
            </>
          )}
        </div>
      </section>
    </main>
  )
}
