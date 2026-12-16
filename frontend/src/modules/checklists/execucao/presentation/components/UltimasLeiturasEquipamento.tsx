import { useEffect, useState } from 'react'
import { consultarLeiturasEquipamento } from '../../../../../app/composicao/preparacao-checklist'
import type { LeituraEquipamento } from '../../domain/leituras'

const data = (instante: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Recife',
  }).format(new Date(instante))

export function UltimasLeiturasEquipamento({ id, frota }: { id: string; frota: string }) {
  const [leituras, definirLeituras] = useState<LeituraEquipamento[] | null>(null)
  const [erro, definirErro] = useState('')
  const [tentativa, definirTentativa] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    definirLeituras(null)
    definirErro('')
    void consultarLeiturasEquipamento(id, controller.signal)
      .then((dados) => {
        if (!controller.signal.aborted) definirLeituras(dados)
      })
      .catch((falha: unknown) => {
        if (!controller.signal.aborted)
          definirErro(
            falha instanceof Error ? falha.message : 'Não foi possível consultar as leituras.',
          )
      })
    return () => controller.abort()
  }, [id, tentativa])
  return (
    <section className="equip-detalhe" aria-label={`Últimas leituras de ${frota}`}>
      <h3>Últimas leituras</h3>
      {erro ? (
        <div role="alert">
          <p>{erro}</p>
          <button type="button" onClick={() => definirTentativa((valor) => valor + 1)}>
            Consultar leituras novamente
          </button>
        </div>
      ) : leituras === null ? (
        <p role="status">Consultando leituras…</p>
      ) : leituras.length === 0 ? (
        <p>Nenhuma leitura disponível neste escopo.</p>
      ) : (
        <dl>
          {leituras.map((leitura) => (
            <div key={leitura.meter}>
              <dt>{leitura.meter === 'HOUR_METER' ? 'Horímetro' : 'Hodômetro'}</dt>
              <dd>
                <strong>
                  {leitura.value} {leitura.meter === 'HOUR_METER' ? 'h' : 'km'}
                </strong>
                <p>
                  Leitura informada em{' '}
                  <time dateTime={leitura.observedAt}>{data(leitura.observedAt)}</time>.
                </p>
                <p>
                  Recebida em <time dateTime={leitura.receivedAt}>{data(leitura.receivedAt)}</time>.
                </p>
                <a
                  href={`/inspecoes/${encodeURIComponent(leitura.orderId)}/checklist?revisaoId=${encodeURIComponent(leitura.revisionId)}`}
                >
                  Consultar inspeção da leitura
                </a>
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}
