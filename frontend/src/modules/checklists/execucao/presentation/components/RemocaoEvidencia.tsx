import { useRef, useState } from 'react'

export function RemocaoEvidencia({
  arquivo,
  ocupado,
  remover,
}: {
  arquivo: { id: string; nome: string }
  ocupado: boolean
  remover: (id: string, motivo: string) => Promise<boolean>
}) {
  const [aberto, definirAberto] = useState(false)
  const [motivo, definirMotivo] = useState('')
  const botao = useRef<HTMLButtonElement>(null)
  return (
    <div className="remocao-evidencia">
      <button
        ref={botao}
        type="button"
        className="button secondary"
        disabled={ocupado}
        aria-expanded={aberto}
        aria-label={`Remover evidência ${arquivo.nome}`}
        onClick={() => definirAberto(!aberto)}
      >
        Remover {arquivo.nome}
      </button>
      {aberto && (
        <fieldset disabled={ocupado}>
          <label>
            Motivo da remoção de {arquivo.nome}
            <textarea
              required
              maxLength={4000}
              value={motivo}
              onChange={(evento) => definirMotivo(evento.target.value)}
            />
          </label>
          <button
            type="button"
            className="button secondary"
            disabled={!motivo.trim()}
            aria-label={`Confirmar remoção de ${arquivo.nome}`}
            onClick={() => void remover(arquivo.id, motivo)}
          >
            Confirmar remoção
          </button>
          <button
            type="button"
            className="button secondary"
            onClick={() => {
              definirAberto(false)
              botao.current?.focus()
            }}
          >
            Cancelar remoção
          </button>
        </fieldset>
      )}
    </div>
  )
}
