import { Link } from 'react-router-dom'
import { IconeEquipamento } from '../../../../../components/Icone'
import { CabecalhoOperacional } from '../../../../../components/layout/CabecalhoOperacional'
import { RevelarCards } from '../../../../../components/feedback/EsqueletoCards'
import { useAtribuicoesHoje } from '../hooks/useAtribuicoesHoje'
import '../styles/InspecoesTecnicoPagina.css'

const formatarHorario = (data: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(data))

export function InspecoesTecnicoPagina({ nomeUsuario }: { nomeUsuario: string }) {
  const { estado, atualizar } = useAtribuicoesHoje(nomeUsuario)
  const hoje = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'full',
    timeZone: 'America/Sao_Paulo',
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
          rotulo="Consultando agenda deste dispositivo"
        >
          {estado.tipo === 'erro' && (
            <div className="atribuicoes-estado" role="alert">
              <strong>Não foi possível ler a agenda.</strong>
              <p>Confira o armazenamento deste navegador e tente novamente.</p>
              <button type="button" onClick={atualizar}>
                Tentar novamente
              </button>
            </div>
          )}
          {estado.tipo === 'pronto' && registros.length === 0 && (
            <div className="atribuicoes-estado" role="status">
              <strong>Nenhuma inspeção atribuída para hoje.</strong>
              <p>Peça ao administrador que agende a tarefa para {nomeUsuario} neste dispositivo.</p>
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
                  <Link className="atribuicao-acao" to="/inspecao-campo">
                    Abrir inspeção de campo <span aria-hidden="true">→</span>
                  </Link>
                </article>
              ))}
            </div>
          )}
        </RevelarCards>
      </section>
      <p className="atribuicoes-origem">
        Agenda salva neste dispositivo. O fluxo de campo ainda não atualiza a situação do
        agendamento automaticamente.
      </p>
    </main>
  )
}
