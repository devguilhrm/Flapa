import '../../../../../components/status/selos-operacionais.css'
import { useRef, useState, type FormEvent } from 'react'
import { sessaoOperacional } from '../../../../../app/composicao/sessao'
import { cancelarOrdemCentral } from '../../../../../app/composicao/inspecoes'
import { IconeEquipamento } from '../../../../../components/Icone'
import { AbasDeslizantes } from '../../../../../components/navigation/AbasDeslizantes'
import type { FiltroInspecao, useInspecoes } from '../hooks/useInspecoes'
import { rotulosSituacao } from '../hooks/useInspecoes'
import { filtrosInspecao } from './opcoes'
import { Link } from 'react-router-dom'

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

  return (
    <section
      id="painel-registros"
      className="painel-aba-inspecoes"
      role="tabpanel"
      aria-labelledby="aba-registros"
    >
      {avisoCancelamento && <p role="status">{avisoCancelamento}</p>}
      {estado.carregando && <p role="status">Carregando inspeções centrais…</p>}
      {estado.erroConsulta && (
        <div role="alert">
          <p>{estado.erroConsulta}</p>
          <button type="button" onClick={estado.recarregar}>
            Tentar novamente
          </button>
        </div>
      )}
      <section className="resumo-inspecoes" aria-label="Resumo de inspeções">
        <article className="cartao-resumo-inspecao" data-situacao="">
          <span>Total de registros</span>
          <strong>{contagens.total}</strong>
          <small>Inspeções registradas</small>
        </article>
        <article className="cartao-resumo-inspecao" data-situacao="EM_ANDAMENTO">
          <span>Em execução</span>
          <strong>{contagens.emAndamento}</strong>
          <small>Inspeções iniciadas pelos técnicos</small>
        </article>
        <article className="cartao-resumo-inspecao" data-situacao="AGUARDANDO_VALIDACAO">
          <span>{estado.demonstracao ? 'Aguardando validação' : 'Em aberto'}</span>
          <strong>{estado.demonstracao ? contagens.aguardando : contagens.emAberto}</strong>
          <small>{estado.demonstracao ? 'Para conferência' : 'Ainda não iniciadas'}</small>
        </article>
        <article className="cartao-resumo-inspecao" data-situacao="CONCLUIDA">
          <span>Concluídas</span>
          <strong>{contagens.concluidas}</strong>
          <small>Inspeções finalizadas</small>
        </article>
        <article className="cartao-resumo-inspecao" data-situacao="CANCELADA">
          <span>Canceladas</span>
          <strong>{contagens.canceladas}</strong>
          <small>Registros cancelados</small>
        </article>
      </section>
      <section className="painel-lista-inspecoes panel" aria-label="Lista de inspeções">
        <div className="cabecalho-lista-inspecoes">
          <div>
            <h2>Registros de inspeção</h2>
            <p>Busque por código, equipamento ou responsável.</p>
          </div>
          <label className="busca-inspecoes">
            <span aria-hidden="true">⌕</span>
            <input
              value={termo}
              maxLength={255}
              onChange={(evento) => definirTermo(evento.target.value)}
              placeholder="Buscar inspeção..."
              aria-label="Buscar inspeção"
            />
          </label>
        </div>

        <AbasDeslizantes
          filtro
          className="filtros-operacao"
          rotulo="Filtrar inspeções por situação"
          valor={filtro}
          aoAlterar={(valor) => definirFiltro(valor as FiltroInspecao)}
          opcoes={filtrosInspecao.map((item) =>
            !estado.demonstracao && item.valor === 'AGUARDANDO_VALIDACAO'
              ? { valor: 'EM_ABERTO', rotulo: 'Em aberto' }
              : { valor: item.valor, rotulo: item.rotulo },
          )}
        />

        {!estado.demonstracao && (
          <div className="filtros-ocorrencias-grade">
            <label className="campo-filtro-ocorrencia">
              Equipamento da ordem
              <select
                value={estado.equipamentoOrdem}
                onChange={(evento) =>
                  estado.definirFiltroOrdem('equipamentoId', evento.target.value)
                }
              >
                <option value="">Todos os equipamentos</option>
                {estado.equipamentosOrdens.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.frota} · {item.modelo}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo-filtro-ocorrencia">
              Abertura desde
              <input
                type="date"
                value={estado.inicioOrdem}
                onChange={(evento) => estado.definirFiltroOrdem('inicio', evento.target.value)}
              />
            </label>
            <label className="campo-filtro-ocorrencia">
              Abertura até
              <input
                type="date"
                value={estado.fimOrdem}
                onChange={(evento) => estado.definirFiltroOrdem('fim', evento.target.value)}
              />
            </label>
            <label className="campo-filtro-ocorrencia">
              Ordenar inspeções
              <select
                value={estado.ordemLista}
                onChange={(evento) =>
                  estado.definirFiltroOrdem(
                    'ordem',
                    evento.target.value === 'latest' ? 'latest' : '',
                  )
                }
              >
                <option value="oldest">Mais antigas primeiro</option>
                <option value="latest">Mais recentes primeiro</option>
              </select>
            </label>
          </div>
        )}
        {estado.erroConsultaOrdens ? (
          <div role="alert">
            <p>{estado.erroConsultaOrdens}</p>
            <button type="button" onClick={estado.recarregar}>
              Repetir consulta
            </button>
          </div>
        ) : estado.consultaOrdensPendente ? (
          <p role="status">Consultando ordens para os filtros selecionados…</p>
        ) : inspecoesVisiveis.length ? (
          <div className="lista-cartoes-inspecoes">
            {inspecoesVisiveis.map((inspecao) => (
              <article
                className="cartao-inspecao"
                data-situacao={inspecao.situacao}
                key={inspecao.id}
              >
                <div className="identidade-inspecao">
                  <span className="codigo-inspecao">{inspecao.codigo}</span>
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
                <p className="tipo-inspecao">{inspecao.titulo}</p>
                {inspecao.revisaoCorrente && (
                  <p>
                    Revisão {inspecao.revisaoCorrente.numero} ·{' '}
                    {inspecao.revisaoCorrente.situacao === 'SEALED' ? 'Selada' : 'Rascunho'}
                  </p>
                )}
                {!estado.demonstracao && (
                  <Link to={`/inspecoes/${inspecao.id}/checklist`}>Abrir inspeção</Link>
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
                <dl className="detalhes-inspecao">
                  <div>
                    <dt>Responsável</dt>
                    <dd>{inspecao.responsavel}</dd>
                  </div>
                  <div>
                    <dt>Iniciada</dt>
                    <dd>{inspecao.iniciadaEm}</dd>
                  </div>
                </dl>
                <div className="progresso-linha-inspecao">
                  <span>Progresso</span>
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
                {inspecao.situacao === 'EM_ANDAMENTO' && (
                  <p className="nota-registro-inspecao">
                    Execução em andamento pelo técnico responsável.
                  </p>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="vazio-inspecoes">
            <strong>Nenhuma inspeção encontrada</strong>
            <span>Ajuste a busca ou selecione outro filtro.</span>
          </div>
        )}
      </section>
    </section>
  )
}
