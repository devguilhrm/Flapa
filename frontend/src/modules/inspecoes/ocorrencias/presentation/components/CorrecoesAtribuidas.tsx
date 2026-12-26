import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { tratamentoCentral } from '../../../../../app/composicao/ocorrencias'
import { useGravacoesApi } from '../../../../../lib/useGravacoesApi'
import type { NaoConformidade } from '../../domain/dados'

export function CorrecoesAtribuidas() {
  const [itens, definirItens] = useState<NaoConformidade[]>([])
  const [carregando, definirCarregando] = useState(true)
  const [erro, definirErro] = useState('')
  const [tentativa, definirTentativa] = useState(0)
  const gravacoes = useGravacoesApi()
  useEffect(() => {
    const controller = new AbortController()
    definirCarregando(true)
    definirErro('')
    void tratamentoCentral
      .atribuidas(controller.signal)
      .then((resultado) => {
        if (!controller.signal.aborted) definirItens(resultado)
      })
      .catch((falha: unknown) => {
        if (!controller.signal.aborted)
          definirErro(
            falha instanceof Error ? falha.message : 'Não foi possível consultar as correções.',
          )
      })
      .finally(() => {
        if (!controller.signal.aborted) definirCarregando(false)
      })
    return () => controller.abort()
  }, [tentativa, gravacoes])
  return (
    <section className="atribuicoes-painel" aria-label="Correções atribuídas">
      <h2>Minhas correções</h2>
      {carregando ? (
        <p role="status">Consultando correções…</p>
      ) : erro ? (
        <div role="alert">
          <p>{erro}</p>
          <button onClick={() => definirTentativa((valor) => valor + 1)}>
            Consultar correções novamente
          </button>
        </div>
      ) : itens.length ? (
        <div className="atribuicoes-grade">
          {itens.map((item) => (
            <article key={item.id} className="atribuicao-card">
              <h3>
                {item.frota} · {item.item}
              </h3>
              <p>{item.descricao}</p>
              <p>{item.responsavel}</p>
              <Link className="atribuicao-acao" to={`/nao-conformidades/${item.id}`}>
                Corrigir {item.frota} · {item.id}
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <p>Nenhuma correção pendente atribuída a você nesta frente.</p>
      )}
    </section>
  )
}
