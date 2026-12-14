import type { ImagemEvidencia as ImagemRecebida } from '../../domain/evidencias'
import { useImagemEvidencia } from '../hooks/useImagemEvidencia'
import '../styles/ImagemEvidencia.css'
export function ImagemEvidencia({
  arquivo,
  consultar,
}: {
  arquivo: { id: string; nome: string }
  consultar: (signal: AbortSignal) => Promise<ImagemRecebida>
}) {
  const estado = useImagemEvidencia(consultar)
  return (
    <section className="imagem-evidencia" aria-label={`Arquivo ${arquivo.nome}`}>
      {estado.url ? (
        <>
          <img src={estado.url} alt={`Evidência ${arquivo.nome}`} />
          <div className="imagem-evidencia-acoes">
            <a
              className="button secondary"
              href={estado.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              Abrir {arquivo.nome}
            </a>
            <a className="button secondary" href={estado.url} download={arquivo.nome}>
              Salvar {arquivo.nome}
            </a>
          </div>
        </>
      ) : (
        <button
          className="button secondary"
          type="button"
          disabled={estado.carregando}
          onClick={() => void estado.carregar()}
        >
          {estado.carregando
            ? `Consultando evidência ${arquivo.nome}`
            : `Visualizar evidência ${arquivo.nome}`}
        </button>
      )}
      {estado.erro && <p role="alert">{estado.erro}</p>}
    </section>
  )
}
