import type { Agendamento } from '../../domain/dados'
import { useDocumentoProgramacao } from '../hooks/useDocumentoProgramacao'

export function DocumentoProgramacao({ item }: { item: Agendamento }) {
  const { url, erro, carregando, carregar } = useDocumentoProgramacao(item)
  if (!item.central?.documentoId) return null
  return (
    <div className="agenda-documento">
      {url ? (
        <>
          <a href={url} target="_blank" rel="noopener noreferrer">
            Abrir PDF
          </a>
          <a href={url} download={`inspecao-${item.frota}.pdf`}>
            Salvar PDF
          </a>
        </>
      ) : (
        <button type="button" disabled={carregando} onClick={() => void carregar()}>
          {carregando ? 'Consultando PDF…' : 'Consultar PDF do atendimento'}
        </button>
      )}
      {erro && <p role="alert">{erro}</p>}
    </div>
  )
}
