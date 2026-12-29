import { modoDemonstracao } from '../../../../../app/composicao/sessao'
import { AgendaEquipeCentral } from '../../../../manutencao/api/presentation/AgendaEquipeCentral'
import { useEffect, useRef, type PointerEvent } from 'react'
import { useLocation } from 'react-router-dom'
import { RevelarCards } from '../../../../../components/feedback/EsqueletoCards'
import { CardResize } from '../../../../../components/layout/CardResize'
import { AbasDeslizantes } from '../../../../../components/navigation/AbasDeslizantes'
import type { Perfil } from '../../../../acessos/api/domain'
import { PainelDisponibilidade } from '../../../../manutencao/api/presentation/PainelDisponibilidade'
import { useOrdensManutencao } from '../../../../manutencao/api/presentation/useOrdensManutencao'
import { PainelNaoConformidades } from '../components/PainelNaoConformidades'
import { PainelOcorrencias } from '../components/PainelOcorrencias'
import { RegistrosInspecoes } from '../components/RegistrosInspecoes'
import type { AbaInspecoes } from '../../domain/consulta'
import { useInspecoes } from '../hooks/useInspecoes'
import '../styles/InspecoesPagina.css'

export function PaginaInspecoes({ perfil = 'administrador' }: { perfil?: Perfil }) {
  const estado = useInspecoes()
  const {
    ordens,
    inspecoes,
    mover,
    erro,
    pronto,
    falhaLeitura,
    atualizar,
    agendar,
    remover,
    limparErro,
    feedback,
  } = useOrdensManutencao()
  const { abaAtiva, definirAbaAtiva, contagensNC, aviso, ultimasOcorrencias } = estado
  const { hash, key } = useLocation()
  useEffect(() => {
    if (hash !== '#painel-registros' || (modoDemonstracao() && !pronto)) return
    const frame = requestAnimationFrame(() => {
      document
        .getElementById('painel-registros')
        ?.scrollIntoView({ block: 'start', behavior: 'instant' })
    })
    return () => cancelAnimationFrame(frame)
  }, [hash, key, pronto])
  const gesto = useRef<{ id: number; x: number; y: number; horizontal: boolean } | null>(null)
  const suprimirClique = useRef(false)
  function cancelarGesto(evento: PointerEvent<HTMLDivElement>) {
    if (evento.target !== evento.currentTarget && evento.type === 'lostpointercapture') return
    gesto.current = null
    evento.currentTarget.style.removeProperty('--secoes-arraste')
  }
  return (
    <main className="pagina-inspecoes pagina-manutencao pagina-operacional">
      {aviso && (
        <p className="notice aviso-inspecoes" role="status">
          {aviso}
        </p>
      )}
      {erro && (
        <div
          className={falhaLeitura ? 'manutencao-erro' : 'manutencao-erro t-erro-formulario'}
          role="alert"
        >
          <span>{erro}</span>
          <button type="button" onClick={falhaLeitura ? atualizar : limparErro}>
            {falhaLeitura ? 'Tentar novamente' : 'Fechar'}
          </button>
        </div>
      )}
      {!modoDemonstracao() ? (
        <AgendaEquipeCentral />
      ) : (
        <RevelarCards carregando={!pronto} formato="agenda" rotulo="Carregando agenda da equipe">
          {pronto && !falhaLeitura && (
            <PainelDisponibilidade
              ordens={ordens}
              inspecoes={inspecoes}
              mover={mover}
              agendar={agendar}
              remover={remover}
              aoAtualizar={atualizar}
              feedback={feedback}
            />
          )}
        </RevelarCards>
      )}

      <AbasDeslizantes
        className="abas-operacao"
        rotulo="Seções de inspeções"
        valor={abaAtiva}
        aoAlterar={(valor) => definirAbaAtiva(valor as AbaInspecoes)}
        opcoes={[
          {
            valor: 'inspecoes',
            rotulo: 'Inspeções',
            id: 'aba-registros',
            painel: 'painel-registros',
          },
          ...(perfil === 'administrador'
            ? [
                {
                  valor: 'nao-conformidades',
                  rotulo: (
                    <>
                      Não conformidades <span className="contagem-aba">{contagensNC.abertas}</span>
                    </>
                  ),
                  id: 'aba-nao-conformidades',
                  painel: 'painel-nao-conformidades',
                },
                {
                  valor: 'ultimas-ocorrencias',
                  rotulo: (
                    <>
                      Últimas ocorrências{' '}
                      <span className="contagem-aba">{ultimasOcorrencias.length}</span>
                    </>
                  ),
                  id: 'aba-ultimas-ocorrencias',
                  painel: 'painel-ultimas-ocorrencias',
                },
              ]
            : []),
        ]}
      />

      <div
        className="conteudo-secoes-inspecoes"
        role="group"
        aria-label="Conteúdo das seções de inspeções"
        onPointerDown={(evento) => {
          gesto.current = null
          suprimirClique.current = false
          if (perfil !== 'administrador' || evento.button !== 0 || evento.isPrimary === false)
            return
          if (
            evento.target instanceof Element &&
            evento.target.closest(
              'input, textarea, select, button, a, summary, .t-tabs, .swipe-row, .resultados-registros, [contenteditable="true"]',
            )
          )
            return
          gesto.current = {
            id: evento.pointerId,
            x: evento.clientX,
            y: evento.clientY,
            horizontal: false,
          }
        }}
        onPointerMove={(evento) => {
          const inicio = gesto.current
          if (!inicio || inicio.id !== evento.pointerId) return
          const dx = evento.clientX - inicio.x
          const dy = evento.clientY - inicio.y
          if (!inicio.horizontal) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return
            if (Math.abs(dx) <= Math.abs(dy) * 1.5) {
              gesto.current = null
              return
            }
            inicio.horizontal = true
            evento.currentTarget.setPointerCapture?.(evento.pointerId)
          }
          evento.preventDefault()
          evento.currentTarget.style.setProperty(
            '--secoes-arraste',
            `${Math.max(-28, Math.min(28, dx * 0.15))}px`,
          )
        }}
        onPointerUp={(evento) => {
          const inicio = gesto.current
          if (inicio && inicio.id !== evento.pointerId) return
          cancelarGesto(evento)
          if (evento.currentTarget.hasPointerCapture?.(evento.pointerId))
            evento.currentTarget.releasePointerCapture(evento.pointerId)
          if (!inicio?.horizontal) return
          suprimirClique.current = true
          const dx = evento.clientX - inicio.x
          if (Math.abs(dx) < 60) return
          const abas: AbaInspecoes[] = ['inspecoes', 'nao-conformidades', 'ultimas-ocorrencias']
          const proxima = abas[abas.indexOf(abaAtiva) + (dx < 0 ? 1 : -1)]
          if (proxima) definirAbaAtiva(proxima)
        }}
        onPointerCancel={cancelarGesto}
        onLostPointerCapture={cancelarGesto}
        onClickCapture={(evento) => {
          if (!suprimirClique.current || evento.detail === 0) return
          evento.preventDefault()
          evento.stopPropagation()
          suprimirClique.current = false
        }}
      >
        {perfil === 'administrador' && (
          <p className="dica-secoes-inspecoes">↔ Deslize neste painel para trocar de seção</p>
        )}
        <CardResize className="consulta-inspecoes-redimensionavel">
          {estado.erroRemocao && (
            <p className="manutencao-erro" role="alert">
              {estado.erroRemocao}
            </p>
          )}
          {estado.totalOcultos > 0 && (
            <p className="notice aviso-remocao-registro">
              {estado.totalOcultos} registro(s) oculto(s) nesta sessão. Totais centrais preservados.{' '}
              <button className="button secondary" onClick={estado.mostrarRegistrosOcultos}>
                Mostrar registros ocultos
              </button>
            </p>
          )}
          {estado.ultimaRemocao && (
            <div className="notice aviso-remocao-registro" role="status">
              <span>
                {estado.ultimaRemocao.codigo} oculto nesta sessão. O registro permanece no servidor.
              </span>
              <button type="button" className="button secondary" onClick={estado.desfazerRemocao}>
                Desfazer ocultação
              </button>
            </div>
          )}
          {abaAtiva === 'inspecoes' && <RegistrosInspecoes estado={estado} />}

          {perfil === 'administrador' && abaAtiva === 'ultimas-ocorrencias' && (
            <PainelOcorrencias estado={estado} />
          )}

          {perfil === 'administrador' && abaAtiva === 'nao-conformidades' && (
            <PainelNaoConformidades estado={estado} />
          )}
        </CardResize>
      </div>
    </main>
  )
}
