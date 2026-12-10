import { useEffect, useState, type FormEvent } from 'react'
import imagemEscavadeiraCaminhao from '../../imagens/campo-escavadeira-caminhao.jpg'
import imagemEscavadeira from '../../imagens/campo-escavadeira.jpg'
import imagemCaminhao from '../../imagens/campo-caminhao.jpg'
import '../styles/PaginaAcesso.css'

type TelaAcesso = 'inicio' | 'login' | 'cadastro' | 'recuperacao'
type Recuperacao = 'email' | 'senha'
const imagensCampo = [imagemEscavadeiraCaminhao, imagemEscavadeira, imagemCaminhao]

function MarcaSistema() {
  return (
    <div
      className="acesso-marca acesso-marca-reserva"
      aria-label="Espaço reservado para a marca do sistema"
    >
      <span className="acesso-marca-simbolo" aria-hidden="true" />
      <span>
        <strong>Empresa</strong>
        <small>INSPEÇÃO DIGITAL</small>
      </span>
    </div>
  )
}

export function PaginaAcesso() {
  const [tela, setTela] = useState<TelaAcesso>('inicio')
  const [recuperacao, setRecuperacao] = useState<Recuperacao>('senha')
  const [aviso, setAviso] = useState('')
  const [slideAtual, setSlideAtual] = useState(0)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const intervalo = window.setInterval(() => {
      setSlideAtual((slide) => (slide + 1) % imagensCampo.length)
    }, 6500)
    return () => window.clearInterval(intervalo)
  }, [])

  function navegar(proxima: TelaAcesso) {
    setAviso('')
    setTela(proxima)
  }

  function enviar(event: FormEvent<HTMLFormElement>, acao: string) {
    event.preventDefault()
    setAviso(
      `${acao} ainda não está disponível. O acesso e o cadastro precisam ser conectados ao serviço de autenticação.`,
    )
  }

  return (
    <main className="acesso-pagina">
      <div className="acesso-layout">
        <aside className="acesso-apresentacao">
          <div className="acesso-slideshow" aria-hidden="true">
            {imagensCampo.map((imagem, indice) => (
              <span
                key={imagem}
                className={
                  indice === slideAtual ? 'acesso-slide acesso-slide-ativo' : 'acesso-slide'
                }
                style={{ backgroundImage: `url(${imagem})` }}
              />
            ))}
          </div>
          <div className="acesso-apresentacao-conteudo" key={tela}>
            <p className="acesso-etiqueta">INSPEÇÃO DIGITAL</p>
            <h1>Mais clareza para cuidar da sua frota.</h1>
            <p className="acesso-apresentacao-texto">
              Acompanhe inspeções, equipamentos e registros de campo em um só lugar.
            </p>
            <div className="acesso-offline-info">
              <span className="acesso-offline-icone" aria-hidden="true">
                ↻
              </span>
              <p>
                <strong>Pronto para o trabalho em campo</strong>
                <span>
                  Registre inspeções offline. Ao se conectar novamente, os dados sincronizam
                  automaticamente.
                </span>
              </p>
            </div>
          </div>
        </aside>

        <section className="acesso-area-formulario" aria-live="polite">
          <header className="acesso-cabecalho-mobile">
            <MarcaSistema />
          </header>
          <div className="acesso-cartao" key={tela}>
            {tela === 'inicio' && (
              <div className="acesso-conteudo">
                <p className="acesso-etiqueta">BEM-VINDO À PLATAFORMA</p>
                <h2>Como deseja continuar?</h2>
                <p className="acesso-descricao">
                  Entre na sua conta ou crie um cadastro para acessar a plataforma.
                </p>
                <div className="acesso-acoes-iniciais">
                  <button
                    className="acesso-botao acesso-botao-primario"
                    onClick={() => navegar('login')}
                  >
                    Fazer login <span aria-hidden="true">→</span>
                  </button>
                  <button
                    className="acesso-botao acesso-botao-secundario"
                    onClick={() => navegar('cadastro')}
                  >
                    Criar cadastro
                  </button>
                </div>
              </div>
            )}

            {tela === 'login' && (
              <div className="acesso-conteudo">
                <button className="acesso-voltar" onClick={() => navegar('inicio')}>
                  ← <span>Voltar</span>
                </button>
                <p className="acesso-etiqueta">ACESSO À CONTA</p>
                <h2>Faça seu login</h2>
                <p className="acesso-descricao">Informe seus dados para continuar.</p>
                <form className="acesso-formulario" onSubmit={(event) => enviar(event, 'O login')}>
                  <label htmlFor="login-identificador">E-mail ou CPF</label>
                  <input
                    id="login-identificador"
                    name="identificador"
                    autoComplete="username"
                    placeholder="nome@empresa.com.br"
                    required
                  />
                  <label htmlFor="login-senha">Senha</label>
                  <input
                    id="login-senha"
                    name="senha"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Digite sua senha"
                    required
                  />
                  <button
                    className="acesso-link-problema"
                    type="button"
                    onClick={() => navegar('recuperacao')}
                  >
                    Problemas para efetuar o login?
                  </button>
                  <button className="acesso-botao acesso-botao-primario" type="submit">
                    Entrar <span aria-hidden="true">→</span>
                  </button>
                </form>
                <p className="acesso-alternativa">
                  Ainda não tem cadastro?{' '}
                  <button onClick={() => navegar('cadastro')}>Criar conta</button>
                </p>
                {aviso && (
                  <p className="acesso-aviso" role="status">
                    {aviso}
                  </p>
                )}
              </div>
            )}

            {tela === 'cadastro' && (
              <div className="acesso-conteudo">
                <button className="acesso-voltar" onClick={() => navegar('inicio')}>
                  ← <span>Voltar</span>
                </button>
                <p className="acesso-etiqueta">NOVO ACESSO</p>
                <h2>Crie seu cadastro</h2>
                <p className="acesso-descricao">
                  Preencha seus dados para solicitar acesso à plataforma.
                </p>
                <form
                  className="acesso-formulario"
                  onSubmit={(event) => enviar(event, 'O cadastro')}
                >
                  <label htmlFor="cadastro-nome">Nome completo</label>
                  <input
                    id="cadastro-nome"
                    name="nome"
                    autoComplete="name"
                    placeholder="Seu nome"
                    maxLength={160}
                    required
                  />
                  <label htmlFor="cadastro-email">E-mail</label>
                  <input
                    id="cadastro-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="nome@empresa.com.br"
                    maxLength={254}
                    required
                  />
                  <label htmlFor="cadastro-senha">Senha</label>
                  <input
                    id="cadastro-senha"
                    name="senha"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Crie uma senha"
                    required
                  />
                  <button className="acesso-botao acesso-botao-primario" type="submit">
                    Criar cadastro <span aria-hidden="true">→</span>
                  </button>
                </form>
                <p className="acesso-alternativa">
                  Já tem uma conta? <button onClick={() => navegar('login')}>Fazer login</button>
                </p>
                {aviso && (
                  <p className="acesso-aviso" role="status">
                    {aviso}
                  </p>
                )}
              </div>
            )}

            {tela === 'recuperacao' && (
              <div className="acesso-conteudo">
                <button className="acesso-voltar" onClick={() => navegar('login')}>
                  ← <span>Voltar ao login</span>
                </button>
                <p className="acesso-etiqueta">AJUDA COM O ACESSO</p>
                <h2>Vamos encontrar uma solução.</h2>
                <p className="acesso-descricao">
                  Escolha o que precisa recuperar e informe o e-mail da sua conta.
                </p>
                <div className="acesso-escolhas" role="group" aria-label="Tipo de recuperação">
                  <button
                    className={recuperacao === 'senha' ? 'selecionado' : ''}
                    onClick={() => {
                      setRecuperacao('senha')
                      setAviso('')
                    }}
                  >
                    Recuperar senha
                  </button>
                  <button
                    className={recuperacao === 'email' ? 'selecionado' : ''}
                    onClick={() => {
                      setRecuperacao('email')
                      setAviso('')
                    }}
                  >
                    Recuperar e-mail
                  </button>
                </div>
                <form
                  className="acesso-formulario"
                  onSubmit={(event) => enviar(event, 'A recuperação')}
                >
                  {recuperacao === 'email' && (
                    <>
                      <label htmlFor="recuperacao-nome">Nome completo</label>
                      <input
                        id="recuperacao-nome"
                        name="nome"
                        autoComplete="name"
                        placeholder="Nome usado no cadastro"
                        required
                      />
                    </>
                  )}
                  <label htmlFor="recuperacao-email">E-mail de contato</label>
                  <input
                    id="recuperacao-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="nome@empresa.com.br"
                    required
                  />
                  <p className="acesso-ajuda">
                    {recuperacao === 'senha'
                      ? 'Enviaremos as instruções para redefinir sua senha.'
                      : 'Use um e-mail alternativo para localizar sua conta.'}
                  </p>
                  <button className="acesso-botao acesso-botao-primario" type="submit">
                    Continuar <span aria-hidden="true">→</span>
                  </button>
                </form>
                {aviso && (
                  <p className="acesso-aviso" role="status">
                    {aviso}
                  </p>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  )
}

export default PaginaAcesso
