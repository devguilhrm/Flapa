import { useState } from 'react'
import { Link } from 'react-router-dom'
import { sessaoOperacional } from '../../../../../app/composicao/sessao'
import { tratamentoCentral } from '../../../../../app/composicao/ocorrencias'
import { instanteNoFuso } from '../../../../../lib/datetime'
import type { NaoConformidade } from '../../domain/dados'
import { useTratamentoCentral } from '../hooks/useTratamentoCentral'

export function TratamentoCentral({
  inicial,
  aoAtualizar,
}: {
  inicial: NaoConformidade
  aoAtualizar: (item: NaoConformidade) => void
}) {
  const estado = useTratamentoCentral(inicial, aoAtualizar)
  const { item } = estado
  const [responsavel, definirResponsavel] = useState(inicial.central?.responsavelId ?? '')
  const [prazo, definirPrazo] = useState('')
  const [descricao, definirDescricao] = useState('')
  const [inicio, definirInicio] = useState('')
  const [observacao, definirObservacao] = useState('')
  const identidade = sessaoOperacional.atual()
  const gestor = identidade?.perfil === 'administrador'
  const central = item.central
  if (!central) return <p role="alert">O registro não contém a versão central.</p>
  const cicloId = central.cycleId
  return (
    <section aria-label="Tratamento central" className="detalhe-tratamento-nc">
      <p>
        Versão {central.versao} · {item.situacao}
      </p>
      <Link to={`/inspecoes/${central.ordemId}/checklist`}>Consultar inspeção de origem</Link>
      {estado.carregando && <p role="status">Carregando ciclo e histórico…</p>}
      {estado.erro && (
        <div role="alert">
          <p>{estado.erro}</p>
          <button type="button" onClick={estado.recarregar}>
            Consultar estado central
          </button>
        </div>
      )}
      <fieldset disabled={estado.carregando || estado.salvando}>
        {gestor && ['NOVA', 'ATRIBUIDA'].includes(item.situacao) && (
          <form
            className="formulario-tratamento-nc"
            onSubmit={(evento) => {
              evento.preventDefault()
              void estado.executar(() =>
                tratamentoCentral.atribuir(
                  item.id,
                  central.versao,
                  responsavel,
                  instanteNoFuso(prazo),
                ),
              )
            }}
          >
            <label>
              Responsável
              <select
                required
                value={responsavel}
                onChange={(evento) => definirResponsavel(evento.target.value)}
              >
                <option value="">Selecione um responsável</option>
                {estado.responsaveis.map((pessoa) => (
                  <option key={pessoa.id} value={pessoa.id}>
                    {pessoa.nome}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Prazo (Recife)
              <input
                required
                type="datetime-local"
                value={prazo}
                onChange={(evento) => definirPrazo(evento.target.value)}
              />
            </label>
            <button className="button primary" type="submit">
              Atribuir responsável
            </button>
          </form>
        )}
        {central.responsavelId === identidade?.id &&
          ['ATRIBUIDA', 'EM_TRATAMENTO'].includes(item.situacao) && (
            <form
              className="formulario-tratamento-nc"
              onSubmit={(evento) => {
                evento.preventDefault()
                void estado.executar(() =>
                  tratamentoCentral.submeter(
                    item.id,
                    central.versao,
                    descricao,
                    instanteNoFuso(inicio),
                  ),
                )
              }}
            >
              <label>
                Ação corretiva
                <textarea
                  required
                  maxLength={4000}
                  value={descricao}
                  onChange={(evento) => definirDescricao(evento.target.value)}
                />
              </label>
              <label>
                Início da intervenção (Recife)
                <input
                  required
                  type="datetime-local"
                  value={inicio}
                  onChange={(evento) => definirInicio(evento.target.value)}
                />
              </label>
              <button className="button primary" type="submit">
                Submeter correção
              </button>
            </form>
          )}
        {item.acaoCorretiva && <p>Ação submetida: {item.acaoCorretiva}</p>}
        {central.cycleId && <p>Ciclo corrente: {central.cycleId}</p>}
        {gestor &&
          item.situacao === 'AGUARDANDO_VERIFICACAO' &&
          cicloId &&
          central.executorId !== identidade?.id && (
            <form
              className="formulario-tratamento-nc"
              onSubmit={(evento) => evento.preventDefault()}
            >
              <label>
                Observação da decisão
                <textarea
                  required
                  maxLength={4000}
                  value={observacao}
                  onChange={(evento) => definirObservacao(evento.target.value)}
                />
              </label>
              <button
                type="button"
                className="button primary"
                disabled={!observacao.trim()}
                onClick={() =>
                  void estado.executar(() =>
                    tratamentoCentral.decidir(item.id, central.versao, cicloId, true, observacao),
                  )
                }
              >
                Aprovar ciclo
              </button>
              <button
                type="button"
                className="button secondary"
                disabled={!observacao.trim()}
                onClick={() =>
                  void estado.executar(() =>
                    tratamentoCentral.decidir(item.id, central.versao, cicloId, false, observacao),
                  )
                }
              >
                Reprovar ciclo
              </button>
            </form>
          )}
        {item.situacao === 'AGUARDANDO_VERIFICACAO' && central.executorId === identidade?.id && (
          <p>Outro gestor precisa verificar sua correção.</p>
        )}
      </fieldset>
      <section className="historico-nao-conformidade" aria-label={`Histórico de ${item.codigo}`}>
        <h4>Histórico de alterações</h4>
        <ol>
          {item.historico.map((evento) => (
            <li key={evento.id}>
              <span>
                {evento.quando} · {evento.ator}
              </span>
              <p>{evento.evento}</p>
            </li>
          ))}
        </ol>
      </section>
    </section>
  )
}
