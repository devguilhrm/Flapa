import type { Agendamento } from '../../domain/dados'
import { useCancelamentoProgramacao } from '../hooks/useCancelamentoProgramacao'

export function DecisaoCancelamento({
  item,
  aoConfirmar,
}: {
  item: Agendamento
  aoConfirmar: (registro: Agendamento) => void
}) {
  const pedido = item.central?.pedidoCancelamento
  const { motivo, definirMotivo, erro, enviando, confirmar } = useCancelamentoProgramacao(
    item,
    aoConfirmar,
  )
  if (!pedido) return null
  if (pedido.state !== 'PENDING') {
    return (
      <p role="status">
        {pedido.state === 'APPROVED' ? 'Pedido aprovado.' : 'Pedido recusado.'}{' '}
        {pedido.decisionReason}
      </p>
    )
  }
  return (
    <fieldset className="agenda-formulario" disabled={enviando}>
      <legend>Pedido de cancelamento</legend>
      <p>{pedido.reason}</p>
      <label>
        Motivo da decisão
        <textarea
          required
          maxLength={4000}
          value={motivo}
          onChange={(evento) => definirMotivo(evento.target.value)}
        />
      </label>
      {erro && <p role="alert">{erro}</p>}
      <div className="agenda-form-acoes">
        <button
          type="button"
          className="button secondary"
          disabled={!motivo.trim()}
          onClick={() => void confirmar('recusar')}
        >
          Recusar pedido
        </button>
        <button
          type="button"
          className="button primary"
          disabled={!motivo.trim()}
          onClick={() => void confirmar('aprovar')}
        >
          Aprovar cancelamento
        </button>
      </div>
    </fieldset>
  )
}
