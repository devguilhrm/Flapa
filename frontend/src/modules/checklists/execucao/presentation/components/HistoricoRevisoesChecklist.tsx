import { Link } from 'react-router-dom'
import type { RevisaoInspecao } from '../../domain/revisoes'
import { useDocumentoRevisao } from '../hooks/useDocumentoRevisao'
import '../styles/HistoricoRevisoesChecklist.css'
function DocumentoDaRevisao({ revisao, ocupado }: { revisao: RevisaoInspecao; ocupado: boolean }) {
  const documento = useDocumentoRevisao(revisao)
  return (
    <div className="documento-revisao">
      {documento.url ? (
        <>
          <a
            className="button secondary"
            href={documento.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            Abrir PDF da revisão {revisao.numero}
          </a>
          <a
            className="button secondary"
            href={documento.url}
            download={`inspecao-revisao-${revisao.numero}.pdf`}
          >
            Salvar PDF da revisão {revisao.numero}
          </a>
        </>
      ) : (
        <button
          className="button secondary"
          type="button"
          disabled={ocupado || documento.carregando}
          onClick={() => void documento.carregar()}
        >
          {documento.carregando
            ? 'Consultando documento...'
            : `Consultar ou emitir PDF da revisão ${revisao.numero}`}
        </button>
      )}
      {documento.erro && <p role="alert">{documento.erro}</p>}
    </div>
  )
}
export function HistoricoRevisoesChecklist({
  ordemId,
  revisoes,
  ocupado,
}: {
  ordemId: string
  revisoes: RevisaoInspecao[]
  ocupado: boolean
}) {
  return (
    <section className="historico-revisoes-checklist panel" aria-label="Revisões e documentos">
      <h2>Revisões e documentos</h2>
      <ul>
        {revisoes.map((revisao) => (
          <li key={revisao.id}>
            <div>
              <strong>
                Revisão {revisao.numero} · {revisao.status === 'SELADA' ? 'Selada' : 'Rascunho'}
              </strong>
              {revisao.motivo && <p>Motivo: {revisao.motivo}</p>}
              <Link
                className="button secondary"
                to={`/inspecoes/${ordemId}/checklist?revisaoId=${encodeURIComponent(revisao.id)}`}
              >
                Consultar revisão {revisao.numero}
              </Link>
            </div>
            {revisao.status === 'SELADA' && (
              <DocumentoDaRevisao revisao={revisao} ocupado={ocupado} />
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
