import { ProgramacaoPagina } from '../modules/inspecoes/agenda/presentation/pages/ProgramacaoPagina'
import { CaixaNotificacoes } from '../modules/notificacoes/caixa/presentation/CaixaNotificacoes'
import type { ReactNode } from 'react'
import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { EsqueletoCards } from '../components/feedback/EsqueletoCards'
import { MovimentoCampos } from '../components/feedback/MovimentoCampos'
import type { Perfil } from '../modules/acessos/sessao/domain/sessao'
import { SessaoProvider, useSessao } from '../modules/acessos/sessao/presentation/hooks/useSessao'
import { LoginPagina } from '../modules/acessos/sessao/presentation/pages/LoginPagina'
import { modoDemonstracao, operacoesSessao } from './composicao/sessao'
import { LayoutAplicacao } from './layout/AppLayout'
import { usePageScrollReset } from './layout/usePageScrollReset'
import { destinoInicial } from './navigation'

const PaginaEquipamentos = lazy(() =>
  import('../modules/equipamentos/cadastro/presentation/pages/EquipamentosPagina').then(
    (modulo) => ({ default: modulo.PaginaEquipamentos }),
  ),
)
const CatalogoChecklistPagina = lazy(() =>
  import('../modules/checklists/publicacao/presentation/pages/CatalogoChecklistPagina').then(
    (modulo) => ({ default: modulo.CatalogoChecklistPagina }),
  ),
)
const PaginaChecklist = lazy(() =>
  import('../modules/checklists/preenchimento/presentation/pages/ChecklistPagina').then(
    (modulo) => ({ default: modulo.PaginaChecklist }),
  ),
)
const PaginaConfiguracoes = lazy(() =>
  import('../modules/configuracoes/preferencias/presentation/pages/ConfiguracoesPagina').then(
    (modulo) => ({ default: modulo.PaginaConfiguracoes }),
  ),
)
const NaoConformidadePagina = lazy(() =>
  import('../modules/inspecoes/ocorrencias/presentation/pages/NaoConformidadePagina').then(
    (modulo) => ({ default: modulo.NaoConformidadePagina }),
  ),
)
const PaginaInspecoes = lazy(() =>
  import('../modules/inspecoes/registros/presentation/pages/InspecoesPagina').then((modulo) => ({
    default: modulo.PaginaInspecoes,
  })),
)
const InspecoesTecnicoPagina = lazy(() =>
  import('../modules/inspecoes/agenda/presentation/pages/InspecoesTecnicoPagina').then(
    (modulo) => ({ default: modulo.InspecoesTecnicoPagina }),
  ),
)
const PaginaChecklistInspecao = lazy(() =>
  import('../modules/checklists/execucao/presentation/pages/ChecklistInspecaoPagina').then(
    (modulo) => ({
      default: modulo.PaginaChecklistInspecao,
    }),
  ),
)
const PaginaInspecaoCampo = lazy(() =>
  import('../modules/inspecoes/campo/presentation/pages/PaginaInspecaoCampo').then((modulo) => ({
    default: modulo.PaginaInspecaoCampo,
  })),
)
const PaginaHome = lazy(() =>
  import('../modules/indicadores/visao-geral/presentation/pages/PaginaHome').then((modulo) => ({
    default: modulo.PaginaHome,
  })),
)
const RadarMetricasPagina = lazy(() =>
  import('../modules/indicadores/radar/presentation/pages/RadarMetricasPagina').then((modulo) => ({
    default: modulo.RadarMetricasPagina,
  })),
)

function Acesso({ children, perfis }: { children: ReactNode; perfis?: Perfil[] }) {
  const { estado, erro, usuario, recarregar } = useSessao()
  if (estado === 'carregando')
    return (
      <main className="estado-sessao">
        <EsqueletoCards rotulo="Verificando sessão" />
      </main>
    )
  if (estado === 'erro')
    return (
      <main className="estado-sessao" role="alert">
        {erro}{' '}
        <button type="button" onClick={() => void recarregar()}>
          Tentar novamente
        </button>
      </main>
    )
  if (!usuario) return <Navigate to="/login" replace />
  if (perfis && !perfis.includes(usuario.perfil))
    return <Navigate to={destinoInicial(usuario.perfil)} replace />
  return children
}

function Rotas() {
  const { usuario } = useSessao()
  return (
    <Suspense fallback={<EsqueletoCards />}>
      <Routes>
        <Route path="login" element={<LoginPagina />} />
        <Route
          element={
            <Acesso>
              <LayoutAplicacao />
            </Acesso>
          }
        >
          <Route
            path="inspecao-campo"
            element={
              <Acesso perfis={['tecnico', 'administrador']}>
                <PaginaInspecaoCampo />
              </Acesso>
            }
          />
          <Route
            index
            element={
              <Acesso perfis={['administrador']}>
                <PaginaHome nomeUsuario={usuario?.nome} />
              </Acesso>
            }
          />
          <Route
            path="equipamentos"
            element={
              <Acesso perfis={['administrador']}>
                <PaginaEquipamentos />
              </Acesso>
            }
          />
          <Route path="manutencao" element={<Navigate to="/radar-metricas" replace />} />
          <Route
            path="radar-metricas"
            element={
              <Acesso perfis={['administrador']}>
                <RadarMetricasPagina />
              </Acesso>
            }
          />
          <Route
            path="checklist"
            element={
              <Acesso perfis={['administrador']}>
                <PaginaChecklist />
              </Acesso>
            }
          />
          <Route
            path="checklists/catalogo"
            element={
              <Acesso perfis={['administrador', 'tecnico']}>
                <CatalogoChecklistPagina />
              </Acesso>
            }
          />
          <Route
            path="inspecoes/:inspecaoId/checklist"
            element={
              <Acesso perfis={['tecnico', 'administrador']}>
                <PaginaChecklistInspecao central={!modoDemonstracao()} />
              </Acesso>
            }
          />
          <Route
            path="nao-conformidades/:id"
            element={
              <Acesso perfis={['tecnico', 'administrador']}>
                <NaoConformidadePagina />
              </Acesso>
            }
          />
          <Route
            path="inspecoes"
            element={
              usuario?.perfil === 'tecnico' ? (
                <InspecoesTecnicoPagina nomeUsuario={usuario.nome} />
              ) : (
                <PaginaInspecoes />
              )
            }
          />
          <Route path="notificacoes" element={<CaixaNotificacoes />} />
          <Route path="programacoes/:id" element={<ProgramacaoPagina />} />
          <Route
            path="configuracoes"
            element={
              <Acesso perfis={['administrador', 'tecnico']}>
                <PaginaConfiguracoes nomeUsuario={usuario?.nome ?? ''} />
              </Acesso>
            }
          />
          <Route path="*" element={<InicioDoPerfil />} />
        </Route>
      </Routes>
    </Suspense>
  )
}

function InicioDoPerfil() {
  const { usuario } = useSessao()
  return <Navigate to={destinoInicial(usuario?.perfil ?? 'administrador')} replace />
}

export default function App() {
  usePageScrollReset()
  return (
    <SessaoProvider operacoes={operacoesSessao}>
      <MovimentoCampos />
      <Rotas />
    </SessaoProvider>
  )
}
