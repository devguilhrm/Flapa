import { useLayoutEffect, useRef } from 'react'
import { useRetificacaoChecklist } from '../hooks/useRetificacaoChecklist'
import '../styles/RetificacaoChecklist.css'
export function RetificacaoChecklist({
  origemId,
  ocupado,
  recarregar,
}: {
  origemId: string
  ocupado: boolean
  recarregar: () => Promise<void>
}) {
  const estado = useRetificacaoChecklist(origemId, recarregar)
  const botaoAbrir = useRef<HTMLButtonElement>(null)
  const estavaAberto = useRef(false)
  useLayoutEffect(() => {
    if (!estado.aberto && estavaAberto.current) botaoAbrir.current?.focus()
    estavaAberto.current = estado.aberto
  }, [estado.aberto])
  if (!estado.aberto)
    return (
      <section className="retificacao-checklist panel" aria-label="Retificação">
        <p>
          Para corrigir esta revisão, crie uma retificação. O conteúdo e o documento anteriores
          permanecem preservados.
        </p>
        <button
          ref={botaoAbrir}
          type="button"
          className="button secondary"
          disabled={ocupado}
          onClick={estado.abrir}
        >
          Retificar revisão
        </button>
      </section>
    )
  return (
    <form
      className="retificacao-checklist panel"
      aria-label="Retificação da revisão"
      onSubmit={(evento) => {
        evento.preventDefault()
        void estado.confirmar()
      }}
    >
      <h2>Retificar revisão</h2>
      <label>
        Motivo da retificação
        <textarea
          autoFocus
          value={estado.motivo}
          maxLength={4000}
          required
          disabled={estado.iniciada || ocupado}
          onChange={(evento) => estado.alterarMotivo(evento.target.value)}
          rows={3}
        />
      </label>
      {estado.erro && (
        <div role="alert">
          <p>{estado.erro}</p>
          <button
            type="button"
            className="button secondary"
            disabled={estado.enviando}
            onClick={() => void estado.recarregar()}
          >
            Descartar motivo e recarregar revisão
          </button>
        </div>
      )}
      <div className="retificacao-acoes">
        <button
          className="button primary"
          type="submit"
          disabled={!estado.motivo.trim() || estado.enviando || ocupado || estado.conflito}
        >
          {estado.enviando
            ? 'Criando retificação...'
            : estado.iniciada
              ? 'Reenviar retificação'
              : 'Criar retificação'}
        </button>
        {!estado.iniciada && (
          <button className="button secondary" type="button" onClick={estado.fechar}>
            Cancelar retificação
          </button>
        )}
      </div>
    </form>
  )
}
