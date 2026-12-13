import type { Agendamento } from '../../domain/dados'
import { usePedidoCancelamento } from '../hooks/usePedidoCancelamento'

export function PedidoCancelamento({
  registro,
  aoConfirmar,
}: {
  registro: Agendamento
  aoConfirmar: (registro: Agendamento) => void
}) {
  const estado = usePedidoCancelamento(registro, aoConfirmar)
  const pedido = registro.central?.pedidoCancelamento

  if (pedido?.state === 'PENDING') {
    return (
      <p role="status">
        Cancelamento solicitado. A programação continua reservada até a decisão do gestor.
      </p>
    )
  }

  return (
    <div className="atribuicao-cancelamento">
      {pedido?.state === 'REJECTED' && (
        <p>Solicitação anterior recusada: {pedido.decisionReason}</p>
      )}
      <button
        type="button"
        className="button secondary"
        aria-expanded={estado.aberto}
        onClick={() => estado.definirAberto(!estado.aberto)}
        disabled={estado.enviando}
      >
        Solicitar cancelamento
      </button>
      {estado.aberto && (
        <form
          className="agenda-formulario"
          onSubmit={(evento) => {
            evento.preventDefault()
            void estado.enviar()
          }}
        >
          <label>
            Motivo do cancelamento
            <textarea
              required
              maxLength={4000}
              value={estado.motivo}
              onChange={(evento) => estado.definirMotivo(evento.target.value)}
              disabled={estado.enviando}
            />
          </label>
          {estado.erro && <p role="alert">{estado.erro}</p>}
          <div className="agenda-form-acoes">
            <button
              type="button"
              className="button secondary"
              disabled={estado.enviando}
              onClick={() => estado.definirAberto(false)}
            >
              Voltar
            </button>
            <button
              type="submit"
              className="button primary"
              disabled={estado.enviando || !estado.motivo.trim()}
            >
              {estado.enviando ? 'Enviando solicitação…' : 'Enviar solicitação'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
