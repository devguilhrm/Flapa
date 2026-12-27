import { useSessao } from '../../../../acessos/api/presentation/useSessao'
import { useState } from 'react'
import { Icone } from '../../../../../components/Icone'
import { CabecalhoOperacional } from '../../../../../components/layout/CabecalhoOperacional'
import { CardResize } from '../../../../../components/layout/CardResize'
import { AbasDeslizantes } from '../../../../../components/navigation/AbasDeslizantes'
import { useConfiguracoes, type PreferenciasAplicacao } from '../hooks/useConfiguracoes'
import '../styles/ConfiguracoesPagina.css'

type PropriedadesAlternancia = {
  titulo: string
  descricao: string
  ativada: boolean
  aoAlterar: (valor: boolean) => void
}

function Alternancia({ titulo, descricao, ativada, aoAlterar }: PropriedadesAlternancia) {
  return (
    <label className="linha-preferencia">
      <span className="texto-preferencia">
        <strong>{titulo}</strong>
        <small>{descricao}</small>
      </span>
      <input
        className="controle-alternancia"
        type="checkbox"
        checked={ativada}
        onChange={(evento) => aoAlterar(evento.target.checked)}
      />
    </label>
  )
}

export function PaginaConfiguracoes({ nomeUsuario = 'Administrador' }: { nomeUsuario?: string }) {
  const { usuario } = useSessao()
  const [abaAtiva, definirAbaAtiva] = useState<'usuario' | 'inspecoes' | 'sistema'>('usuario')
  const {
    preferencias,
    aviso,
    erro,
    carregando,
    salvando,
    consultar,
    demo,
    alterarPreferencia,
    salvarPreferencias,
    restaurarPadrao,
    temaEscuro,
    definirTemaEscuro,
  } = useConfiguracoes()
  const atualizar = (campo: keyof PreferenciasAplicacao) => (valor: boolean) =>
    alterarPreferencia(campo, valor)

  return (
    <main className="pagina-configuracoes pagina-operacional">
      <CabecalhoOperacional
        contexto="ADMINISTRAÇÃO / PREFERÊNCIAS"
        titulo="Configurações"
        descricao="Ajuste sua experiência de uso e os avisos da operação."
        detalhe={
          demo
            ? 'Preferências deste dispositivo'
            : 'Avisos por usuário no servidor · tema e rascunho neste navegador'
        }
      />

      {carregando && <p role="status">Consultando preferências…</p>}
      {erro && (
        <div role="alert">
          {erro}
          <button type="button" onClick={consultar}>
            Consultar preferências
          </button>
        </div>
      )}
      {aviso && (
        <p className="notice aviso-configuracoes" role="status">
          {aviso}
        </p>
      )}

      <AbasDeslizantes
        rotulo="Abas de configurações"
        valor={abaAtiva}
        aoAlterar={(valor) => definirAbaAtiva(valor as 'usuario' | 'inspecoes' | 'sistema')}
        opcoes={[
          { valor: 'usuario', rotulo: 'Usuário' },
          { valor: 'inspecoes', rotulo: 'Inspeções' },
          { valor: 'sistema', rotulo: 'Sistema' },
        ]}
      />

      <CardResize>
        <div className="conteudo-configuracoes" role="tabpanel" inert={carregando || salvando}>
          {abaAtiva === 'usuario' && (
            <section
              className="painel-configuracoes painel-usuario panel"
              aria-labelledby="titulo-usuario"
            >
              <header className="cabecalho-configuracoes">
                <span className="icone-configuracao">
                  <Icone nome="usuario" />
                </span>
                <div>
                  <h2 id="titulo-usuario">Usuário</h2>
                  <p>Preferências pessoais desta conta.</p>
                </div>
              </header>
              <div className="resumo-usuario">
                <strong>{usuario?.nome ?? nomeUsuario}</strong>
                <span>{usuario?.perfil === 'tecnico' ? 'Técnico' : 'Administrador'}</span>
              </div>
              <div className="lista-preferencias">
                <Alternancia
                  titulo="Tema escuro"
                  descricao="Ativar ou desativar o tema escuro em todas as páginas."
                  ativada={temaEscuro}
                  aoAlterar={definirTemaEscuro}
                />
              </div>
              <p className="nota-configuracao">
                A preferência de tema é aplicada imediatamente e salva neste navegador.
              </p>
            </section>
          )}

          {abaAtiva === 'sistema' && (
            <section className="painel-configuracoes panel" aria-labelledby="titulo-notificacoes">
              <header className="cabecalho-configuracoes">
                <span className="icone-configuracao">
                  <Icone nome="sino" />
                </span>
                <div>
                  <h2 id="titulo-notificacoes">Notificações</h2>
                  <p>Escolha quais avisos aparecem nesta experiência.</p>
                </div>
              </header>
              <div className="lista-preferencias">
                <Alternancia
                  titulo="Avisos no sistema"
                  descricao="Ativar contador e consulta automática de avisos. A caixa manual e o histórico permanecem disponíveis quando desligado."
                  ativada={preferencias.avisosNoSistema}
                  aoAlterar={atualizar('avisosNoSistema')}
                />
                <Alternancia
                  titulo="Resumo de inspeções"
                  descricao="Mostrar na caixa interna um resumo das inspeções centrais da frente autorizada. Sem envio por e-mail ou push."
                  ativada={preferencias.resumoDeInspecoes}
                  aoAlterar={atualizar('resumoDeInspecoes')}
                />
              </div>
            </section>
          )}

          {abaAtiva === 'inspecoes' && (
            <section
              className="painel-configuracoes panel"
              aria-labelledby="titulo-inspecoes-config"
            >
              <header className="cabecalho-configuracoes">
                <span className="icone-configuracao">
                  <Icone nome="checklist" />
                </span>
                <div>
                  <h2 id="titulo-inspecoes-config">Inspeções</h2>
                  <p>Preferências locais para o preenchimento de checklists.</p>
                </div>
              </header>
              <div className="lista-preferencias">
                <Alternancia
                  titulo="Salvar rascunho automaticamente"
                  descricao="Salvar automaticamente a edição comum deste usuário/frente. A cópia offline preparada sempre preserva alterações, mesmo com esta opção desligada."
                  ativada={preferencias.salvarRascunhoAutomaticamente}
                  aoAlterar={atualizar('salvarRascunhoAutomaticamente')}
                />
              </div>
              <p className="nota-configuracao">
                O rascunho automático é uma preferência local deste contexto. Desligar não apaga
                conteúdo existente.
              </p>
            </section>
          )}

          {abaAtiva === 'sistema' && (
            <section
              className="painel-configuracoes painel-sobre panel"
              aria-labelledby="titulo-sobre"
            >
              <header className="cabecalho-configuracoes">
                <span className="icone-configuracao">
                  <Icone nome="info" />
                </span>
                <div>
                  <h2 id="titulo-sobre">Sobre o sistema</h2>
                  <p>Informações do sistema.</p>
                </div>
              </header>
              <dl className="informacoes-sistema">
                <div>
                  <dt>Aplicação</dt>
                  <dd>Sistema de inspeção digital</dd>
                </div>
                <div>
                  <dt>Versão</dt>
                  <dd>Alpha 0.0.1</dd>
                </div>
                <div>
                  <dt>Ambiente</dt>
                  <dd>
                    <span className="selo-demonstrativo">
                      {demo
                        ? 'Demonstração local'
                        : 'API integrada · identificação operacional MVP'}
                    </span>
                  </dd>
                </div>
              </dl>
            </section>
          )}
        </div>
      </CardResize>

      <footer className="acoes-configuracoes">
        <button
          className="button secondary"
          type="button"
          disabled={carregando || salvando}
          onClick={restaurarPadrao}
        >
          Restaurar padrão
        </button>
        <button
          className="button primary"
          type="button"
          disabled={carregando || salvando}
          onClick={salvarPreferencias}
        >
          Salvar preferências
        </button>
      </footer>
    </main>
  )
}
