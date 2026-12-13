import { Link } from 'react-router-dom'
import { RevelarCards } from '../../../../../components/feedback/EsqueletoCards'
import { IconeEquipamento } from '../../../../../components/Icone'
import { CabecalhoOperacional } from '../../../../../components/layout/CabecalhoOperacional'
import { useAtribuicoesHoje } from '../hooks/useAtribuicoesHoje'
import { PedidoCancelamento } from '../components/PedidoCancelamento'
import '../styles/InspecoesTecnicoPagina.css'

const formatarHorario = (data: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Recife',
  }).format(new Date(data))

export function InspecoesTecnicoPagina({ nomeUsuario }: { nomeUsuario: string }) {
  const { estado, atualizar, substituir, demonstracao } = useAtribuicoesHoje(nomeUsuario)
  const hoje = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'full',
    timeZone: 'America/Recife',
  }).format(new Date())
  const registros = estado.tipo === 'pronto' ? estado.registros : []

  return (
    <main className="pagina-atribuicoes pagina-operacional">
      <CabecalhoOperacional
        contexto="OPERAÇÃO / MINHA PROGRAMAÇÃO"
        titulo="Inspeções"
        descricao="Suas inspeções agendadas para hoje. Abra uma tarefa para seguir ao campo."
        detalhe={hoje}
      />

      <section className="atribuicoes-painel" aria-labelledby="titulo-atribuicoes">
        <div className="atribuicoes-cabecalho">
          <div>
            <span className="atribuicoes-sobrelinha">AGENDA DO DIA</span>
            <h2 id="titulo-atribuicoes">Para fazer hoje</h2>
            <p>Agendamentos atribuídos a {nomeUsuario}.</p>
          </div>
          {estado.tipo === 'pronto' && (
            <div
              className="atribuicoes-total"
              aria-label={`${registros.length} inspeções pendentes`}
            >
              <strong>{registros.length}</strong>
              <span>{registros.length === 1 ? 'pendente' : 'pendentes'}</span>
            </div>
          )}
        </div>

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
              <strong>Nenhuma inspeção atribuída para hoje.</strong>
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
                    <span>Prevista</span>
                  </div>
                  <div className="atribuicao-equipamento">
                    <IconeEquipamento categoria={item.categoria} />
                    <div>
                      <h3>{item.frota}</h3>
                      <p>{item.equipamento}</p>
                    </div>
                  </div>
                  <dl className="atribuicao-dados">
                    <div>
                      <dt>Checklist</dt>
                      <dd>{item.checklist}</dd>
                    </div>
                    <div>
                      <dt>Frente</dt>
                      <dd>{item.frente}</dd>
                    </div>
                  </dl>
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
                  {!demonstracao && item.central && (
                    <PedidoCancelamento registro={item} aoConfirmar={substituir} />
                  )}
                </article>
              ))}
            </div>
          )}
        </RevelarCards>
      </section>
      <p className="atribuicoes-origem">
        {demonstracao
          ? 'Agenda salva neste dispositivo. O fluxo de campo ainda não atualiza a situação do agendamento automaticamente.'
          : 'Agenda central da frente selecionada. Cada programação mantém sua própria identificação.'}
      </p>
    </main>
  )
}
