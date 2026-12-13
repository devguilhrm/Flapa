import type { Agendamento } from '../../domain/dados'
import { useCancelamentoProgramacao } from '../hooks/useCancelamentoProgramacao'

export function CancelamentoProgramacao({
  item,
  aoConfirmar,
  aoFechar,
}: {
  item: Agendamento
  aoConfirmar: (item: Agendamento) => void
  aoFechar: () => void
}) {
  const { motivo, definirMotivo, erro, enviando, confirmar } = useCancelamentoProgramacao(
    item,
    aoConfirmar,
  )

  return (
    <form
      className="agenda-formulario"
      onSubmit={(evento) => {
        evento.preventDefault()
        void confirmar()
      }}
    >
      <p>Cancelar programação de {item.frota}</p>
      <label>
        Motivo do cancelamento da programação
        <textarea
          required
          maxLength={4000}
          value={motivo}
          disabled={enviando}
          onChange={(evento) => definirMotivo(evento.target.value)}
        />
      </label>
      {erro && <p role="alert">{erro}</p>}
      <button type="submit" disabled={enviando || !motivo.trim()}>
        {enviando ? 'Confirmando cancelamento…' : 'Confirmar cancelamento'}
      </button>
      <button type="button" disabled={enviando} onClick={aoFechar}>
        Voltar
      </button>
    </form>
  )
}
