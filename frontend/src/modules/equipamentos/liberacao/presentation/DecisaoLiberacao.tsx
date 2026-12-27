import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { liberacaoEquipamento as servico } from '../../../../app/composicao/liberacao'
import { sessaoOperacional } from '../../../../app/composicao/sessao'
import { useGravacoesApi } from '../../../../lib/useGravacoesApi'
import type { EstadoUso } from '../domain/dados'
import './DecisaoLiberacao.css'
const rotulos = { UNRECORDED: 'Não registrada', BLOCKED: 'Bloqueado', RELEASED: 'Liberado' }
const causas: Record<string, string> = {
  ACTIVE_HIGH_NONCONFORMITY: 'NC alta/crítica ativa impede liberar.',
  NEW_IMPEDIMENT: 'Novo impedimento exige outra decisão explícita após saneamento.',
  EQUIPMENT_INACTIVE: 'Equipamento baixado.',
  REACTIVATION_REQUIRES_DECISION: 'Reativação exige nova decisão de uso.',
  BASIS_SUPERSEDED: 'O fundamento foi superado por outra revisão.',
  NO_DECISION: 'Sem autorização de uso registrada.',
  DECISION: 'Decisão registrada pelo gestor.',
}
export function DecisaoLiberacao(props: { equipamentoId: string; revisaoId?: string }) {
  const contexto = sessaoOperacional.atual()
  return (
    <PainelLiberacao
      key={`${contexto?.id}:${contexto?.frenteId}:${props.equipamentoId}`}
      {...props}
    />
  )
}
function PainelLiberacao({
  equipamentoId,
  revisaoId,
}: {
  equipamentoId: string
  revisaoId?: string
}) {
  const [estado, setEstado] = useState<EstadoUso | null>(null)
  const [leituraInicial] = useState(() => {
    try {
      return { pendente: servico.pendente(equipamentoId), erro: '' }
    } catch (falha) {
      return {
        pendente: null,
        erro:
          falha instanceof Error ? falha.message : 'Não foi possível recuperar a decisão local.',
      }
    }
  })
  const [pendente, setPendente] = useState(leituraInicial.pendente)
  const [escolha, setEscolha] = useState(pendente ? (pendente.released ? 'release' : 'block') : '')
  const [motivo, setMotivo] = useState(pendente?.reason ?? '')
  const [erro, setErro] = useState(leituraInicial.erro)
  const [mensagem, setMensagem] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [confirmar, setConfirmar] = useState(false)
  const [tentativa, setTentativa] = useState(0)
  const gravacoes = useGravacoesApi()
  useEffect(() => {
    const c = new AbortController()
    void servico
      .consultar(equipamentoId, c.signal)
      .then((d) => {
        if (!c.signal.aborted) setEstado(d)
      })
      .catch((e: unknown) => {
        if (!c.signal.aborted)
          setErro(e instanceof Error ? e.message : 'Falha ao consultar liberação.')
      })
    return () => c.abort()
  }, [equipamentoId, tentativa, gravacoes])
  async function enviar() {
    if (ocupado || !estado) return
    setOcupado(true)
    setErro('')
    setMensagem('')
    try {
      if (!pendente && !escolha) throw new Error('Selecione a decisão de uso.')
      await servico.decidir(
        pendente ?? {
          equipmentId: equipamentoId,
          revisionId: revisaoId ?? '',
          expectedEquipmentVersion: estado.equipmentVersion,
          released: escolha === 'release',
          reason: motivo,
        },
      )
      setPendente(null)
      setMensagem('Decisão registrada no servidor.')
      setEscolha('')
      setMotivo('')
      setTentativa((n) => n + 1)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Falha ao registrar decisão.')
      try {
        setPendente(servico.pendente(equipamentoId))
      } catch {
        /* conteúdo inválido permanece preservado */
      }
    } finally {
      setOcupado(false)
    }
  }
  async function descartar() {
    if (!pendente) return
    setOcupado(true)
    try {
      setEstado(await servico.descartar(equipamentoId, pendente.id, confirmar))
      setPendente(null)
      setConfirmar(false)
      setErro('')
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Falha ao consultar decisão.')
    } finally {
      setOcupado(false)
    }
  }
  return (
    <section className="decisao-liberacao" aria-label="Liberação de uso">
      <h3>Liberação de uso</h3>
      {estado ? (
        <>
          <strong>{rotulos[estado.state]}</strong>
          <p>{causas[estado.reason] ?? estado.reason}</p>
          <p>Consulta: {new Date(estado.evaluatedAt).toLocaleString('pt-BR')}</p>
        </>
      ) : (
        <p role="status">Consultando liberação…</p>
      )}
      {erro && <p role="alert">{erro}</p>}
      {mensagem && <p role="status">{mensagem}</p>}
      <button type="button" onClick={() => setTentativa((n) => n + 1)}>
        Consultar situação de uso
      </button>
      {sessaoOperacional.atual()?.perfil === 'administrador' &&
        estado &&
        (revisaoId || pendente) && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void enviar()
            }}
          >
            <fieldset disabled={ocupado || Boolean(pendente)}>
              <label>
                Decisão de uso
                <select required value={escolha} onChange={(e) => setEscolha(e.target.value)}>
                  <option value="">Selecione</option>
                  <option value="block">Bloquear</option>
                  <option value="release">Liberar</option>
                </select>
              </label>
              <label>
                Motivo da decisão
                <textarea
                  required
                  maxLength={4000}
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                />
              </label>
            </fieldset>
            {pendente && (
              <p>
                Decisão aguardando confirmação: {pendente.released ? 'liberar' : 'bloquear'} ·{' '}
                {pendente.reason}
              </p>
            )}
            <button disabled={ocupado} type="submit">
              {pendente ? 'Reenviar decisão' : 'Registrar decisão'}
            </button>
            {pendente && (
              <>
                <label>
                  <input
                    type="checkbox"
                    checked={confirmar}
                    onChange={(e) => setConfirmar(e.target.checked)}
                  />
                  Confirmo descartar somente a decisão local; isso não desfaz registro central.
                </label>
                <button
                  type="button"
                  disabled={ocupado || !confirmar}
                  onClick={() => void descartar()}
                >
                  Descartar decisão local
                </button>
              </>
            )}
          </form>
        )}
      {estado && (
        <section aria-label="Histórico de decisões">
          <h4>Histórico de decisões</h4>
          {estado.history.items.map((d) => (
            <article key={d.id}>
              <p>
                {d.released ? 'Liberação' : 'Bloqueio'} · {d.actorName} ·{' '}
                {new Date(d.decidedAt).toLocaleString('pt-BR')}
              </p>
              <p>{d.reason}</p>
              <Link to={`/inspecoes/${d.orderId}/checklist?revisaoId=${d.revisionId}`}>
                Consultar revisão de fundamento
              </Link>
            </article>
          ))}
        </section>
      )}
    </section>
  )
}
