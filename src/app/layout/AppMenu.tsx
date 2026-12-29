import Settings02Icon from '@hugeicons/core-free-icons/Settings02Icon'
import { HugeiconsIcon } from '@hugeicons/react'
import { useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import logoSidebar from '../../assets/logo-sidebar.png'
import { AlternadorArmazenamentoChecklist } from '../../components/checklists/AlternadorArmazenamentoChecklist'
import { Icone } from '../../components/Icone'
import { CardResize } from '../../components/layout/CardResize'
import { BranchedMenu, type RamoMenu } from '../../components/navigation/BranchedMenu'
import type { Perfil } from '../../modules/acessos/sessao/domain/sessao'
import { destinoInicial, navegacaoDoPerfil } from '../navigation'
import './AppMenu.css'
import './BranchedMenu.css'

export function MenuAplicacao({ perfil }: { perfil: Perfil }) {
  const [recolhido, definirRecolhido] = useState(() => window.innerWidth < 768)
  const controleMenu = useRef<HTMLButtonElement>(null)
  const localizacao = useLocation()
  const itens = navegacaoDoPerfil(perfil)
  const ramos: RamoMenu[] =
    perfil === 'administrador'
      ? [
          {
            label: 'Gestão',
            children: itens
              .filter((item) => item.icone !== 'configuracoes')
              .map((item) => ({
                value: item.caminho,
                label: item.rotulo,
                icon: <Icone nome={item.icone} />,
              })),
          },
          {
            label: 'Configuração',
            children: itens
              .filter((item) => item.icone === 'configuracoes')
              .map((item) => ({
                value: item.caminho,
                label: item.rotulo,
                icon: <HugeiconsIcon icon={Settings02Icon} size={20} strokeWidth={1.7} />,
              })),
          },
        ]
      : [
          {
            label: 'Operação',
            children: itens.map((item) => ({
              value: item.caminho,
              label: item.rotulo,
              icon: <Icone nome={item.icone} />,
            })),
          },
        ].filter((ramo) => ramo.children.length > 0)

  function recolherMenu() {
    definirRecolhido(true)
    controleMenu.current?.focus()
  }

  return (
    <aside
      className={`sidebar sidebar-ramificada${recolhido ? ' sidebar-recolhida' : ''}`}
      onKeyDown={(evento) => {
        if (evento.key !== 'Escape' || recolhido) return
        evento.preventDefault()
        recolherMenu()
      }}
    >
      <div className="sidebar-cabecalho">
        <NavLink className="brand" to={destinoInicial(perfil)} aria-label="Ir para página inicial">
          <img className="brand-logo" src={logoSidebar} alt="" width="100" height="62" />
        </NavLink>
        <button
          ref={controleMenu}
          className="menu-recolher"
          type="button"
          aria-label={recolhido ? 'Expandir menu' : 'Recolher menu'}
          aria-expanded={!recolhido}
          aria-controls="menu-lateral-conteudo"
          onClick={() => definirRecolhido((atual) => !atual)}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            aria-hidden="true"
          >
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </div>
      <CardResize id="menu-lateral-conteudo" className="sidebar-conteudo">
        {recolhido ? (
          <nav className="menu-compacto" aria-label="Menu principal">
            {itens.map((item) => (
              <NavLink
                key={item.caminho}
                to={item.caminho}
                title={item.rotulo}
                aria-label={item.rotulo}
              >
                <Icone nome={item.icone} />
              </NavLink>
            ))}
          </nav>
        ) : (
          <BranchedMenu
            items={ramos}
            activeValue={localizacao.pathname}
            onSelect={() => {
              if (window.innerWidth < 768) recolherMenu()
            }}
          />
        )}
      </CardResize>
      <div className="sidebar-bottom">
        <AlternadorArmazenamentoChecklist />
      </div>
    </aside>
  )
}
