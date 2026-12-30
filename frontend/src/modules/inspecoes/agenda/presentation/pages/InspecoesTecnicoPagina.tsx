import { CorrecoesAtribuidas } from '../../../ocorrencias/presentation/components/CorrecoesAtribuidas'
import { useState } from 'react'
import type { Agendamento, PeriodoAgenda } from '../../domain/dados'
import { Link } from 'react-router-dom'
import { RevelarCards } from '../../../../../components/feedback/EsqueletoCards'
import { IconeEquipamento } from '../../../../../components/Icone'
import { CabecalhoOperacional } from '../../../../../components/layout/CabecalhoOperacional'
import { useAtribuicoesHoje } from '../hooks/useAtribuicoesHoje'
import { PedidoCancelamento } from '../components/PedidoCancelamento'
import { HistoricoInspecoesCampo } from '../../../campo/presentation/components/HistoricoInspecoesCampo'
import '../styles/InspecoesTecnicoPagina.css'

const formatarHorario = (data: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Recife',
  }).format(new Date(data))

export function InspecoesTecnicoPagina({ nomeUsuario }: { nomeUsuario: string }) {
  const {
    estado,
    atualizar,
    substituir,
    demonstracao,
    periodo,
    definirPeriodo,
    data,
    definirData,
  } = useAtribuicoesHoje(nomeUsuario)
  const [situacao, definirSituacao] = useState<Agendamento['situacao'] | 'TODAS'>('PENDENTE')
  const hoje = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'full',
    timeZone: 'America/Recife',
  }).format(new Date())
  const todos = estado.tipo === 'pronto' ? estado.registros : []
  const registros = todos.filter((item) => situacao === 'TODAS' || item.situacao === situacao)
  const pendentes = todos.filter((item) => item.situacao === 'PENDENTE').length

  return (
    <main className="pagina-atribuicoes pagina-operacional">
      <CabecalhoOperacional
        contexto="OPERAÇÃO / MINHA PROGRAMAÇÃO"
        titulo="Inspeções"
        descricao="Consulte suas inspeções agendadas e abra uma tarefa para seguir ao campo."
        detalhe={hoje}
      />

      {demonstracao && <HistoricoInspecoesCampo />}

      <section className="atribuicoes-painel" aria-labelledby="titulo-atribuicoes">
        <div className="atribuicoes-cabecalho">
          <div>
            <span className="atribuicoes-sobrelinha">MINHA AGENDA</span>
            <h2 id="titulo-atribuicoes">
              {periodo === 'hoje' ? 'Para fazer hoje' : 'Programações do período'}
            </h2>
            <p>Agendamentos atribuídos a {nomeUsuario}.</p>
          </div>
          {estado.tipo === 'pronto' && (
            <div className="atribuicoes-total" aria-label={`${pendentes} inspeções pendentes`}>
              <strong>{pendentes}</strong>
              <span>{pendentes === 1 ? 'pendente' : 'pendentes'}</span>
            </div>
          )}
        </div>

        {!demonstracao && (
          <div className="atribuicoes-filtros">
            <label>
              Período da agenda pessoal
              <select
                value={periodo}
                onChange={(evento) => definirPeriodo(evento.target.value as PeriodoAgenda)}
              >
                <option value="hoje">Hoje</option>
                <option value="semana">Esta semana</option>
                <option value="mes">Este mês</option>
                <option value="data">Data específica</option>
              </select>
            </label>
            {periodo === 'data' && (
              <label>
                Data da agenda pessoal
                <input
                  type="date"
                  required
                  value={data}
                  onChange={(evento) => evento.target.value && definirData(evento.target.value)}
                />
              </label>
            )}
            <label>
              Situação da programação
              <select
                value={situacao}
                onChange={(evento) => definirSituacao(evento.target.value as typeof situacao)}
              >
                <option value="PENDENTE">Pendentes</option>
                <option value="ATENDIDA">Atendidas</option>
                <option value="CANCELADA">Canceladas</option>
                <option value="TODAS">Todas</option>
              </select>
            </label>
          </div>
        )}
        <RevelarCards
          carregando={estado.tipo === 'carregando'}
          formato="lista"
          rotulo={
            demonstracao ? 'Consultando agenda deste dispositivo' : 'Consultando agenda central'
          }
        >
          {estado.tipo === 'erro' && (
            <div className="atribuicoes-estado" role="alert">
              <strong>Não foi possível ler a agenda.</strong>
              <p>
                {demonstracao
                  ? 'Confira o armazenamento deste navegador e tente novamente.'
                  : estado.mensagem}
              </p>
              <button type="button" onClick={atualizar}>
                Tentar novamente
              </button>
            </div>
          )}
          {estado.tipo === 'pronto' && registros.length === 0 && (
            <div className="atribuicoes-estado" role="status">
              <strong>
                {periodo === 'hoje' && situacao === 'PENDENTE'
                  ? 'Nenhuma inspeção atribuída para hoje.'
                  : 'Nenhuma programação para os filtros selecionados.'}
              </strong>
              <p>
                {demonstracao
                  ? `Peça ao administrador que agende a tarefa para ${nomeUsuario} neste dispositivo.`
                  : `Peça ao gestor que programe uma inspeção para ${nomeUsuario}.`}
              </p>
            </div>
          )}
          {registros.length > 0 && (
            <div className="atribuicoes-grade">
              {registros.map((item) => (
                <article className="atribuicao-card" key={item.id}>
                  <div className="atribuicao-topo">
                    <time dateTime={item.programadaPara}>
                      {formatarHorario(item.programadaPara)}
                    </time>
                    <span>
                      {item.situacao === 'PENDENTE'
                        ? 'Prevista'
                        : item.situacao === 'ATENDIDA'
                          ? 'Atendida'
                          : 'Cancelada'}
                    </span>
                  </div>
                  <div className="atribuicao-equipamento">
                    <IconeEquipamento categoria={item.categoria} />
                    <div>
                      <h3>{item.frota}</h3>
                      <p>{item.equipamento}</p>
                    </div>
                  </div>
                  <dl className="atribuicao-dados">
                    {!demonstracao && (
                      <div>
                        <dt>Duração</dt>
                        <dd>{item.duracaoMinutos} min</dd>
                      </div>
                    )}
                    {item.central && (
                      <div>
                        <dt>Origem</dt>
                        <dd>{item.central.naoConformidadeId ? 'Ocorrência' : 'Rotina'}</dd>
                      </div>
                    )}
                    <div>
                      <dt>Checklist</dt>
                      <dd>{item.checklist}</dd>
                    </div>
                    <div>
                      <dt>Frente</dt>
                      <dd>{item.frente}</dd>
                    </div>
                  </dl>
                  {item.situacao === 'PENDENTE' && (
                    <Link
                      className="atribuicao-acao"
                      to={
                        demonstracao
                          ? '/inspecao-campo'
                          : `/inspecao-campo?${new URLSearchParams({ programacaoId: item.id, equipamentoId: item.equipamentoId ?? '' })}`
                      }
                    >
                      Abrir inspeção de campo <span aria-hidden="true">→</span>
                    </Link>
                  )}
                  {!demonstracao && item.situacao === 'PENDENTE' && item.central && (
                    <PedidoCancelamento registro={item} aoConfirmar={substituir} />
                  )}
                </article>
              ))}
            </div>
          )}
        </RevelarCards>
      </section>
      {!demonstracao && <CorrecoesAtribuidas />}
      <p className="atribuicoes-origem">
        {demonstracao
          ? 'Agenda salva neste dispositivo. O fluxo de campo ainda não atualiza a situação do agendamento automaticamente.'
          : 'Agenda central da frente selecionada. Cada programação mantém sua própria identificação.'}
      </p>
    </main>
  )
}
