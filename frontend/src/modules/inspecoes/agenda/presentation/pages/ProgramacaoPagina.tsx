import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { agendaCentral } from '../../../../../app/composicao/agenda'
import { CabecalhoOperacional } from '../../../../../components/layout/CabecalhoOperacional'
import type { Agendamento, ExecucaoProgramada } from '../../domain/dados'
export function ProgramacaoPagina() {
  const { id } = useParams<{ id: string }>()
  const [dados, definirDados] = useState<{
    reserva: Agendamento
    execucao: ExecucaoProgramada | null
  } | null>(null)
  const [erro, definirErro] = useState('')
  const [tentativa, definirTentativa] = useState(0)
  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    definirDados(null)
    definirErro('')
    void Promise.all([
      agendaCentral.obter(id, controller.signal),
      agendaCentral.consultarExecucao(id, controller.signal),
    ])
      .then(([reserva, execucao]) => {
        if (!controller.signal.aborted) definirDados({ reserva, execucao })
      })
      .catch((falha: unknown) => {
        if (!controller.signal.aborted)
          definirErro(
            falha instanceof Error ? falha.message : 'Não foi possível consultar a programação.',
          )
      })
    return () => controller.abort()
  }, [id, tentativa])
  return (
    <main className="pagina-operacional">
      <CabecalhoOperacional
        contexto="OPERAÇÃO / PROGRAMAÇÃO"
        titulo="Programação de inspeção"
        descricao="Dados centrais da reserva vinculada ao aviso."
        detalhe={id ?? ''}
      />
      {erro && (
        <p role="alert">
          {erro}
          <button type="button" onClick={() => definirTentativa((n) => n + 1)}>
            Tentar novamente
          </button>
        </p>
      )}
      {!erro && !dados && <p role="status">Consultando programação…</p>}
      {dados && (
        <section className="panel" aria-label="Detalhes da programação">
          <h2>
            {dados.reserva.frota} · {dados.reserva.equipamento}
          </h2>
          <dl>
            <dt>Inspetor</dt>
            <dd>{dados.reserva.inspetor}</dd>
            <dt>Frente</dt>
            <dd>{dados.reserva.frente}</dd>
            <dt>Checklist</dt>
            <dd>{dados.reserva.checklist}</dd>
            <dt>Programada para</dt>
            <dd>{dados.reserva.programadaPara}</dd>
            <dt>Situação</dt>
            <dd>{dados.reserva.situacao}</dd>
          </dl>
          {dados.reserva.central?.pedidoCancelamento && (
            <p>
              Pedido de cancelamento: {dados.reserva.central.pedidoCancelamento.reason} ·{' '}
              {dados.reserva.central.pedidoCancelamento.decisionReason ??
                dados.reserva.central.pedidoCancelamento.state}
            </p>
          )}
          {dados.reserva.central?.naoConformidadeId && (
            <Link to={`/nao-conformidades/${dados.reserva.central.naoConformidadeId}`}>
              Consultar NC de origem
            </Link>
          )}
          {dados.execucao ? (
            <Link
              to={`/inspecoes/${dados.execucao.ordemId}/checklist?revisaoId=${dados.execucao.revisaoId}`}
            >
              Consultar execução vinculada
            </Link>
          ) : (
            dados.reserva.situacao === 'PENDENTE' && (
              <Link to={`/inspecao-campo?programacaoId=${id}`}>Abrir inspeção de campo</Link>
            )
          )}
        </section>
      )}
      <Link to="/inspecoes">Voltar à agenda</Link>
    </main>
  )
}
