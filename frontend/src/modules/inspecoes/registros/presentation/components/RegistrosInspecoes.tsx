import '../../../../../components/status/selos-operacionais.css'
import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { sessaoOperacional } from '../../../../../app/composicao/sessao'
import { cancelarOrdemCentral } from '../../../../../app/composicao/inspecoes'
import { Icone, IconeEquipamento } from '../../../../../components/Icone'
import { AbasDeslizantes } from '../../../../../components/navigation/AbasDeslizantes'
import type { useInspecoes } from '../hooks/useInspecoes'
import { rotulosSituacao, type FiltroInspecao } from '../../domain/consulta'
import { useRolagemFiltros } from '../hooks/useRolagemFiltros'
import { FiltrosConsulta } from './FiltrosConsulta'
import { DetalhesRegistro } from './DetalhesRegistro'
import { RegistroDeslizavel } from './RegistroDeslizavel'
import { filtrosInspecao } from './opcoes'

export function RegistrosInspecoes({ estado }: { estado: ReturnType<typeof useInspecoes> }) {
  const { contagens, inspecoesVisiveis, termo, definirTermo, filtro, definirFiltro } = estado
  const [ordem, definirOrdem] = useState<{ id: string; versao: number }>()
  const [avisoCancelamento, definirAvisoCancelamento] = useState('')
  const [erroCancelamento, definirErroCancelamento] = useState('')
  const [enviando, definirEnviando] = useState(false)
  const ocupado = useRef(false)
  const gestor = !estado.demonstracao && sessaoOperacional.atual()?.perfil === 'administrador'

  async function cancelar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!ordem || ocupado.current) return
    const motivo = String(new FormData(evento.currentTarget).get('motivo') ?? '').trim()
    if (!motivo) {
      definirErroCancelamento('Informe o motivo do cancelamento da ordem.')
      return
    }
    ocupado.current = true
    definirEnviando(true)
    definirErroCancelamento('')
    try {
      await cancelarOrdemCentral(ordem.id, ordem.versao, motivo)
      definirOrdem(undefined)
      definirAvisoCancelamento('Ordem de serviço cancelada no servidor.')
    } catch (erro) {
      definirErroCancelamento(erro instanceof Error ? erro.message : 'Cancelamento não confirmado.')
    } finally {
      ocupado.current = false
      definirEnviando(false)
    }
  }

  const {
    filtrosInspecao: criterios,
    definirFiltrosInspecao,
    opcoesEquipamentosInspecoes,
    temFiltrosInspecao,
    limparFiltrosInspecao,
  } = estado
  const painel = useRolagemFiltros(JSON.stringify([termo, filtro, criterios]))
  const situacoes = filtrosInspecao.map((item) =>
    !estado.demonstracao && item.valor === 'AGUARDANDO_VALIDACAO'
      ? { valor: 'EM_ABERTO' as const, rotulo: 'Em aberto' }
      : item,
  )
  const gesto = useRef<{ id: number; x: number; y: number; horizontal: boolean } | null>(null)
  const suprimirClique = useRef(false)
  return (
    <section
      id="painel-registros"
      ref={painel}
      className="painel-aba-inspecoes"
      role="tabpanel"
      aria-labelledby="aba-registros"
    >
      {avisoCancelamento && <p role="status">{avisoCancelamento}</p>}
      {estado.carregando && <p role="status">Carregando inspeções centrais…</p>}
      {estado.erroConsulta && (
        <div role="alert">
          {estado.erroConsulta}
          <button onClick={estado.recarregar}>Tentar novamente</button>
        </div>
      )}
      <section className="painel-lista-inspecoes" aria-label="Lista de inspeções">
        <div
          className="bloco-registros-inspecoes panorama-registros"
          role="group"
          aria-label="Panorama de inspeções"
        >
          <div className="cabecalho-lista-inspecoes">
            <div>
              <h2>Registros de inspeção</h2>
              <p>Busque por código, equipamento ou responsável.</p>
            </div>
          </div>
          <section className="resumo-inspecoes" aria-label="Resumo de inspeções">
            <article className="cartao-resumo-inspecao" data-situacao="">
              <span>
                <Icone nome="inspecoes" tamanho={18} />
                Total de registros
              </span>
              <strong>{contagens.total}</strong>
              <small>Inspeções registradas</small>
            </article>
            <article className="cartao-resumo-inspecao" data-situacao="EM_ANDAMENTO">
              <span>
                <Icone nome="manutencao" tamanho={18} />
                Em execução
              </span>
              <strong>{contagens.emAndamento}</strong>
              <small>Inspeções iniciadas pelos técnicos</small>
            </article>
            <article className="cartao-resumo-inspecao" data-situacao="AGUARDANDO_VALIDACAO">
              <span>
                <Icone nome="relogio" tamanho={18} />
                {estado.demonstracao ? 'Aguardando validação' : 'Em aberto'}
              </span>
              <strong>{estado.demonstracao ? contagens.aguardando : contagens.emAberto}</strong>
              <small>{estado.demonstracao ? 'Para conferência' : 'Ainda não iniciadas'}</small>
            </article>
            <article className="cartao-resumo-inspecao" data-situacao="CONCLUIDA">
              <span>
                <Icone nome="checklist" tamanho={18} />
                Concluídas
              </span>
              <strong>{contagens.concluidas}</strong>
              <small>Inspeções finalizadas</small>
            </article>
            <article className="cartao-resumo-inspecao" data-situacao="CANCELADA">
              <span>
                <Icone nome="cancelar" tamanho={18} />
                Canceladas
              </span>
              <strong>{contagens.canceladas}</strong>
              <small>Registros cancelados</small>
            </article>
          </section>
        </div>
        <div
          className="bloco-registros-inspecoes filtros-registros"
          role="group"
          aria-label="Filtros de inspeções"
        >
          <div className="controles-consulta-inspecoes">
            <label className="busca-inspecoes">
              <Icone nome="busca" tamanho={19} />
              <input
                type="search"
                value={termo}
                onChange={(evento) => definirTermo(evento.target.value)}
                placeholder="Buscar inspeção..."
                aria-label="Buscar inspeção"
              />
            </label>
          </div>

          <FiltrosConsulta
            incluirCriticidade={estado.demonstracao}
            filtros={criterios}
            aoAlterar={definirFiltrosInspecao}
            equipamentos={opcoesEquipamentosInspecoes}
            rotuloPeriodo="Filtrar inspeções por período"
          />
          {!estado.demonstracao && (
            <label className="campo-filtro-ocorrencia">
              Ordenar inspeções
              <select
                value={estado.ordemLista}
                onChange={(e) =>
                  estado.definirFiltroOrdem('ordem', e.target.value === 'latest' ? 'latest' : '')
                }
              >
                <option value="oldest">Mais antigas primeiro</option>
                <option value="latest">Mais recentes primeiro</option>
              </select>
            </label>
          )}

          <AbasDeslizantes
            filtro
            className="filtros-operacao"
            rotulo="Filtrar inspeções por situação"
            valor={filtro}
            aoAlterar={(valor) => definirFiltro(valor as FiltroInspecao)}
            opcoes={situacoes.map((item) => ({ valor: item.valor, rotulo: item.rotulo }))}
          />
        </div>
        <div
          className="bloco-registros-inspecoes resultados-registros"
          role="group"
          aria-label="Resultados de inspeções"
          onPointerDownCapture={(evento) => {
            if (evento.button !== 0 || evento.isPrimary === false) {
              gesto.current = null
              return
            }
            suprimirClique.current = false
            if (
              evento.target instanceof Element &&
              evento.target.closest(
                'input, textarea, select, button, a, summary, .t-tabs, [contenteditable="true"]',
              )
            )
              return
            gesto.current = {
              id: evento.pointerId,
              x: evento.clientX,
              y: evento.clientY,
              horizontal: false,
            }
            evento.stopPropagation()
          }}
          onPointerMoveCapture={(evento) => {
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
            evento.stopPropagation()
            evento.currentTarget.style.setProperty(
              '--registros-arraste',
              `${Math.max(-28, Math.min(28, dx * 0.15))}px`,
            )
          }}
          onPointerUpCapture={(evento) => {
            const inicio = gesto.current
            gesto.current = null
            evento.currentTarget.style.removeProperty('--registros-arraste')
            if (evento.currentTarget.hasPointerCapture?.(evento.pointerId))
              evento.currentTarget.releasePointerCapture(evento.pointerId)
            if (!inicio || inicio.id !== evento.pointerId) return
            const dx = evento.clientX - inicio.x
            const dy = evento.clientY - inicio.y
            if (Math.abs(dx) < 60 || Math.abs(dx) <= Math.abs(dy) * 1.5) return
            suprimirClique.current = true
            evento.stopPropagation()
            const indice = situacoes.findIndex((item) => item.valor === filtro)
            const proximo = situacoes[indice + (dx < 0 ? 1 : -1)]
            if (proximo) definirFiltro(proximo.valor)
          }}
          onPointerCancel={(evento) => {
            gesto.current = null
            evento.currentTarget.style.removeProperty('--registros-arraste')
          }}
          onLostPointerCapture={(evento) => {
            if (evento.target !== evento.currentTarget) return
            gesto.current = null
            evento.currentTarget.style.removeProperty('--registros-arraste')
          }}
          onClickCapture={(evento) => {
            if (!suprimirClique.current || evento.detail === 0) return
            evento.preventDefault()
            evento.stopPropagation()
            suprimirClique.current = false
          }}
        >
          <div className="recorte-inspecoes">
            <span role="status">
              {inspecoesVisiveis.length} resultado{inspecoesVisiveis.length === 1 ? '' : 's'}
            </span>
            {temFiltrosInspecao && (
              <button
                type="button"
                className="botao-limpar-filtros"
                onClick={limparFiltrosInspecao}
              >
                Limpar filtros
              </button>
            )}
          </div>
          {estado.erroConsultaOrdens ? (
            <div role="alert">
              {estado.erroConsultaOrdens}
              <button onClick={estado.recarregar}>Repetir consulta</button>
            </div>
          ) : estado.consultaOrdensPendente ? (
            <p role="status">Consultando ordens para os filtros selecionados…</p>
          ) : inspecoesVisiveis.length ? (
            <div className="lista-cartoes-inspecoes">
              {inspecoesVisiveis.map((inspecao) => (
                <RegistroDeslizavel
                  key={inspecao.id}
                  codigo={inspecao.codigo}
                  aoRemover={() => estado.removerRegistro('inspecao', inspecao.id, inspecao.codigo)}
                >
                  <article
                    className="cartao-inspecao"
                    data-situacao={inspecao.situacao}
                    key={inspecao.id}
                  >
                    <div className="identidade-inspecao">
                      <span className="codigo-inspecao">
                        <Icone nome="inspecoes" tamanho={15} />
                        {inspecao.codigo}
                      </span>
                      <span className={`selo-inspecao situacao-${inspecao.situacao.toLowerCase()}`}>
                        {rotulosSituacao[inspecao.situacao]}
                      </span>
                    </div>
                    <h3 className="identidade-frota">
                      <IconeEquipamento categoria={inspecao.equipamento?.categoria} />
                      <span>
                        <strong>{inspecao.equipamento?.frota ?? 'Equipamento'}</strong>
                        <small>
                          {inspecao.equipamento
                            ? `${inspecao.equipamento.fabricante} ${inspecao.equipamento.modelo}`
                            : 'Cadastro indisponível'}
                        </small>
                      </span>
                    </h3>
                    <div className="progresso-linha-inspecao">
                      <span>
                        <Icone nome="manutencao" tamanho={15} />
                        Progresso
                      </span>
                      <strong>{inspecao.progresso}%</strong>
                      <div
                        role="progressbar"
                        aria-label={`Progresso da inspeção ${inspecao.codigo}`}
                        aria-valuenow={inspecao.progresso}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <i style={{ width: `${inspecao.progresso}%` }} />
                      </div>
                    </div>
                    {inspecao.revisaoCorrente && (
                      <p>
                        Revisão {inspecao.revisaoCorrente.numero} ·{' '}
                        {inspecao.revisaoCorrente.situacao === 'SEALED' ? 'Selada' : 'Rascunho'}
                      </p>
                    )}
                    {!estado.demonstracao && (
                      <Link to={`/inspecoes/${inspecao.id}/checklist`}>Abrir inspeção</Link>
                    )}
                    {estado.demonstracao && inspecao.origem === 'CAMPO_DEMO' && (
                      <>
                        <p>Registro demonstrativo local · sem recebimento pelo servidor.</p>
                        <Link to={`/inspecao-campo?inspecaoId=${encodeURIComponent(inspecao.id)}`}>
                          Abrir inspeção de campo
                        </Link>
                      </>
                    )}
                    {inspecao.motivoCancelamento && (
                      <p>Motivo do cancelamento: {inspecao.motivoCancelamento}</p>
                    )}
                    {gestor &&
                      inspecao.versaoOrdem !== undefined &&
                      (inspecao.situacao === 'EM_ANDAMENTO' || inspecao.situacao === 'EM_ABERTO') &&
                      (ordem?.id === inspecao.id ? (
                        <form
                          className="agenda-formulario"
                          onSubmit={(evento) => void cancelar(evento)}
                        >
                          <label>
                            Motivo do cancelamento da ordem
                            <textarea name="motivo" required maxLength={4000} disabled={enviando} />
                          </label>
                          {erroCancelamento && <p role="alert">{erroCancelamento}</p>}
                          <button type="submit" disabled={enviando}>
                            Confirmar cancelamento da ordem
                          </button>
                          <button
                            type="button"
                            disabled={enviando}
                            onClick={() => definirOrdem(undefined)}
                          >
                            Voltar
                          </button>
                        </form>
                      ) : (
                        <button
                          type="button"
                          disabled={enviando}
                          onClick={() => {
                            if (inspecao.versaoOrdem === undefined) return
                            definirOrdem({ id: inspecao.id, versao: inspecao.versaoOrdem })
                            definirAvisoCancelamento('')
                            definirErroCancelamento('')
                          }}
                        >
                          Cancelar ordem de serviço
                        </button>
                      ))}
                    <DetalhesRegistro>
                      <p className="tipo-inspecao">
                        <Icone nome="checklist" tamanho={16} />
                        {inspecao.titulo}
                      </p>
                      <dl className="detalhes-inspecao">
                        <div>
                          <dt>
                            <Icone nome="usuario" tamanho={15} />
                            Responsável
                          </dt>
                          <dd>{inspecao.responsavel}</dd>
                        </div>
                        <div>
                          <dt>
                            <Icone nome="calendario" tamanho={15} />
                            Iniciada
                          </dt>
                          <dd>{inspecao.iniciadaEm}</dd>
                        </div>
                      </dl>
                      {inspecao.situacao === 'EM_ANDAMENTO' && (
                        <p className="nota-registro-inspecao">
                          Execução em andamento pelo técnico responsável.
                        </p>
                      )}
                    </DetalhesRegistro>
                  </article>
                </RegistroDeslizavel>
              ))}
            </div>
          ) : (
            <div className="vazio-inspecoes">
              <strong>Nenhuma inspeção encontrada</strong>
              <span>Ajuste a busca ou selecione outro filtro.</span>
            </div>
          )}
        </div>
      </section>
    </section>
  )
}
