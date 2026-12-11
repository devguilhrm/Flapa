import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { destinoInicial } from '../../../../../app/navigation'
import logo from '../../../../../assets/logo-sidebar.png'
import { useSessao } from '../hooks/useSessao'
import '../styles/LoginPagina.css'
import { modoDemonstracao } from '../../../../../app/composicao/sessao'
import { SelecaoOperacionalPagina } from './SelecaoOperacionalPagina'

export function LoginPagina() {
  return modoDemonstracao() ? <LoginDemonstracaoPagina /> : <SelecaoOperacionalPagina />
}

function LoginDemonstracaoPagina() {
  const { estado, usuario, entrar, recarregar } = useSessao()
  const [email, definirEmail] = useState('')
  const [senha, definirSenha] = useState('')
  const [enviando, definirEnviando] = useState(false)
  const [erro, definirErro] = useState('')

  if (estado === 'autenticado' && usuario)
    return <Navigate to={destinoInicial(usuario.perfil)} replace />

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    definirErro('')
    definirEnviando(true)
    try {
      await entrar(email, senha)
    } catch (falha) {
      definirErro(
        (falha as { status?: number }).status === 401
          ? 'E-mail ou senha inválidos.'
          : 'Não foi possível iniciar a sessão neste navegador.',
      )
    } finally {
      definirEnviando(false)
    }
  }

  return (
    <main className="login-pagina">
      <div className="login-conteudo">
        <header className="login-marca">
          <img src={logo} alt="FLAPA" width="100" height="62" />
          <span>Sistema de inspeções</span>
        </header>
        <section className="login-cartao" aria-labelledby="titulo-login">
          <div className="login-abertura">
            <span className="login-sinal" aria-hidden="true" />
            Acesso ao sistema
          </div>
          <h1 id="titulo-login">Bem-vindo de volta</h1>
          <p>Entre com sua conta para continuar as inspeções.</p>
          {estado === 'erro' ? (
            <div className="login-aviso" role="alert">
              Não foi possível acessar a sessão neste navegador.{' '}
              <button type="button" onClick={() => void recarregar()}>
                Tentar novamente
              </button>
            </div>
          ) : (
            <form className="login-formulario" onSubmit={enviar}>
              <label htmlFor="login-email">E-mail</label>
              <input
                id="login-email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(evento) => definirEmail(evento.target.value)}
                required
                disabled={enviando || estado === 'carregando'}
                placeholder="seu.email@empresa.com"
              />
              <label htmlFor="login-senha">Senha</label>
              <input
                id="login-senha"
                type="password"
                autoComplete="current-password"
                value={senha}
                onChange={(evento) => definirSenha(evento.target.value)}
                required
                disabled={enviando || estado === 'carregando'}
              />
              {erro && (
                <p className="login-erro t-erro-formulario" role="alert">
                  {erro}
                </p>
              )}
              <button
                className="login-entrar"
                type="submit"
                disabled={enviando || estado === 'carregando'}
              >
                {enviando
                  ? 'Entrando…'
                  : estado === 'carregando'
                    ? 'Verificando sessão…'
                    : 'Entrar'}
              </button>
            </form>
          )}
        </section>
        <p className="login-rodape">Acesso demonstrativo · sessão salva nesta aba</p>
      </div>
      <aside className="login-painel" aria-label="Sistema de inspeções">
        <div className="login-painel-conteudo">
          <span>OPERAÇÃO EM CAMPO</span>
          <strong>
            Registros claros.
            <br />
            Decisões seguras.
          </strong>
          <p>Inspeções e equipamentos em uma experiência simples para cada função.</p>
        </div>
        <div className="login-painel-marca" aria-hidden="true">
          F<span>/</span>
        </div>
      </aside>
    </main>
  )
}
