import { useState } from 'react'
import { Link } from 'react-router-dom'
import { tratamentoCentral } from '../../../../../app/composicao/ocorrencias'
import type { CandidataReinspecao, ReinspecaoVinculada, NaoConformidade } from '../../domain/dados'

export function Reinspecoes({
  id,
  versao,
  vinculadas,
  podeVincular,
  executar,
}: {
  id: string
  versao: number
  vinculadas: ReinspecaoVinculada[]
  podeVincular: boolean
  executar: (operacao: () => Promise<NaoConformidade>) => Promise<void>
}) {
  const [candidatas, definirCandidatas] = useState<CandidataReinspecao[]>()
  const [revisao, definirRevisao] = useState('')
  const [consultando, definirConsultando] = useState(false)
  const [erro, definirErro] = useState('')
  async function consultar() {
    definirConsultando(true)
    definirErro('')
    try {
      definirCandidatas(await tratamentoCentral.candidatas(id))
    } catch (falha) {
      definirErro(
        falha instanceof Error ? falha.message : 'Não foi possível consultar reinspeções.',
      )
    } finally {
      definirConsultando(false)
    }
  }
  return (
    <section aria-label="Reinspeções vinculadas">
      <h4>Reinspeções vinculadas</h4>
      <p>
        Uma reinspeção conforme fornece comprovação. O encerramento exige a decisão independente
        sobre o ciclo corrente.
      </p>
      <ul>
        {vinculadas.map((item) => (
          <li key={item.id}>
            <Link to={`/inspecoes/${item.orderId}/checklist?revisaoId=${item.revisionId}`}>
              Reinspeção {item.revisionId}
            </Link>
            <p>
              Conforme · {item.inspectorName} ·{' '}
              {new Date(item.completedAt).toLocaleString('pt-BR', { timeZone: 'America/Recife' })}
            </p>
          </li>
        ))}
      </ul>
      {podeVincular && (
        <>
          <button type="button" disabled={consultando} onClick={() => void consultar()}>
            Consultar reinspeções compatíveis
          </button>
          {consultando && <p role="status">Consultando reinspeções…</p>}
          {erro && <p role="alert">{erro}</p>}
          {candidatas &&
            (candidatas.length ? (
              <form
                className="formulario-tratamento-nc"
                onSubmit={(evento) => {
                  evento.preventDefault()
                  void executar(() => tratamentoCentral.vincular(id, versao, revisao))
                }}
              >
                <label>
                  Reinspeção conforme
                  <select
                    required
                    value={revisao}
                    onChange={(evento) => definirRevisao(evento.target.value)}
                  >
                    <option value="">Selecione uma revisão</option>
                    {candidatas
                      .filter((item) => !vinculadas.some((v) => v.revisionId === item.revisionId))
                      .map((item) => (
                        <option key={item.revisionId} value={item.revisionId}>
                          {item.orderId} · {item.inspectorName} · {item.completedAt}
                        </option>
                      ))}
                  </select>
                </label>
                <button type="submit" disabled={!revisao}>
                  Vincular reinspeção
                </button>
              </form>
            ) : (
              <p>
                Nenhuma reinspeção concluída e conforme do mesmo equipamento e item está disponível
                nesta frente.
              </p>
            ))}
        </>
      )}
    </section>
  )
}
