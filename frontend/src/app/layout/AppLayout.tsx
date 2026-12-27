import { SinoNotificacoes } from '../../modules/notificacoes/caixa/presentation/SinoNotificacoes'
import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AlternadorArmazenamentoChecklist } from '../../components/checklists/AlternadorArmazenamentoChecklist'
import { EsqueletoCards } from '../../components/feedback/EsqueletoCards'
import { AlternadorTema } from '../../components/theme/AlternadorTema'
import { useSessao } from '../../modules/acessos/sessao/presentation/hooks/useSessao'
import { navegacao } from '../navigation'
import './AppLayout.css'
import { MenuAplicacao } from './AppMenu'

export function LayoutAplicacao() {
  const localizacao = useLocation()
  const { usuario, sair } = useSessao()
  if (!usuario) return null
  const pagina =
    navegacao.find(
      (item) =>
        item.caminho === localizacao.pathname ||
        localizacao.pathname.startsWith(item.caminho + '/'),
    )?.rotulo ?? 'Página inicial'
  const iniciais = usuario.nome
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join('')
    .toUpperCase()
  const caminho = localizacao.pathname
  const formato =
    caminho === '/inspecoes'
      ? 'agenda'
      : caminho.includes('checklist') || caminho === '/equipamentos'
        ? 'lista'
        : 'painel'

  return (
    <div className={`shell${localizacao.pathname === '/inspecao-campo' ? ' shell-campo' : ''}`}>
      <MenuAplicacao perfil={usuario.perfil} />

      <div className="main-area">
        <header className="topbar" aria-label="Barra da aplicação">
          <span className="top-title">
            Empresa <span>/ {pagina}</span>
          </span>
          <div className="top-actions">
            <SinoNotificacoes />
            <AlternadorTema />
            <span className="avatar" aria-hidden="true">
              {iniciais}
            </span>
            <span className="profile-name">
              <b>{usuario.nome}</b>
              {usuario.frenteNome && <small>{usuario.frenteNome}</small>}
              {usuario.offline && (
                <small>Contexto offline preparado · acesso central será revalidado</small>
              )}
              <small>{usuario.perfil === 'administrador' ? 'Administrador' : 'Técnico'}</small>
            </span>
            <button className="sair-sessao" type="button" onClick={() => void sair()}>
              Sair
            </button>
          </div>
        </header>

        <section className="content">
          <Suspense fallback={<EsqueletoCards formato={formato} rotulo={`Carregando ${pagina}`} />}>
            <div className="rota-revelada" key={caminho}>
              <Outlet />
            </div>
          </Suspense>
          <footer className="footer">
            <span>Empresa</span>
            <AlternadorArmazenamentoChecklist />
          </footer>
        </section>
      </div>
    </div>
  )
}
