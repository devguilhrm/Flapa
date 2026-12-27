import { Reinspecoes } from './Reinspecoes'
import { DecisaoLiberacao } from '../../../../equipamentos/api/presentation/DecisaoLiberacao'
import { rotulosCriticidade } from '../../../registros/domain/consulta'
import { EvidenciasCorrecao } from './EvidenciasCorrecao'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { sessaoOperacional } from '../../../../../app/composicao/sessao'
import { tratamentoCentral } from '../../../../../app/composicao/ocorrencias'
import { instanteNoFuso } from '../../../../../lib/datetime'
import type { NaoConformidade } from '../../domain/dados'
import { useTratamentoCentral } from '../hooks/useTratamentoCentral'

export function TratamentoCentral({
  inicial,
  id,
  aoAtualizar,
}: {
  inicial?: NaoConformidade
  id?: string
  aoAtualizar: (item: NaoConformidade) => void
}) {
  const estado = useTratamentoCentral(id ?? inicial?.id ?? '', aoAtualizar)
  const { item } = estado
  const [responsavel, definirResponsavel] = useState(inicial?.central?.responsavelId ?? '')
  const [prazo, definirPrazo] = useState('')
  const [descricao, definirDescricao] = useState('')
  const [inicio, definirInicio] = useState('')
  const [observacao, definirObservacao] = useState('')
  const [arquivo, definirArquivo] = useState<File>()
  const [justificativa, definirJustificativa] = useState('')
  const identidade = sessaoOperacional.atual()
  const gestor = identidade?.perfil === 'administrador'
  const central = item?.central
  if (!item)
    return (
      <section aria-label="Tratamento central">
        <p role={estado.erro ? 'alert' : 'status'}>
          {estado.erro || 'Carregando ciclo e histórico…'}
        </p>
        {estado.erro && <button onClick={estado.recarregar}>Consultar estado central</button>}
      </section>
    )
  if (!central) return <p role="alert">O registro não contém a versão central.</p>
  const cicloId = central.cycleId
  return (
    <section aria-label="Tratamento central" className="detalhe-tratamento-nc">
      {id && (
        <header>
          <h2>
            {item.frota} · {item.item}
          </h2>
          <p>{item.descricao}</p>
          <p>
            Criticidade: {rotulosCriticidade[item.criticidade]} · Responsável:{' '}
            {item.responsavel || 'Não atribuído'}
          </p>
          <p>
            Prazo:{' '}
            {item.prazo
              ? new Date(item.prazo).toLocaleString('pt-BR', { timeZone: 'America/Recife' })
              : 'Não definido'}
          </p>
          <p>NC {item.id}</p>
          <p>A resolução desta NC não libera automaticamente o equipamento para uso.</p>
        </header>
      )}
      {!id && <Link to={`/nao-conformidades/${item.id}`}>Abrir detalhe completo da NC</Link>}
      {id && (
        <DecisaoLiberacao
          equipamentoId={item.equipamentoId}
          revisaoId={central.revisaoAtualSelada ? central.revisaoAtualId : undefined}
        />
      )}
      <p>
        Versão {central.versao} · {item.situacao}
      </p>
      <Link
        to={`/inspecoes/${central.ordemId}/checklist${central.revisaoOrigemId ? `?revisaoId=${central.revisaoOrigemId}` : ''}`}
      >
        Consultar inspeção de origem
      </Link>
      {estado.carregando && <p role="status">Carregando ciclo e histórico…</p>}
      {estado.erro && (
        <div role="alert">
          <p>{estado.erro}</p>
          <button type="button" onClick={estado.recarregar}>
            Consultar estado central
          </button>
        </div>
      )}
      <Reinspecoes
        key={item.id}
        id={item.id}
        versao={central.versao}
        vinculadas={central.reinspecoes ?? []}
        podeVincular={Boolean(
          gestor &&
            !['RESOLVIDA', 'CANCELADA'].includes(item.situacao) &&
            !estado.carregando &&
            !estado.salvando &&
            !estado.erro,
        )}
        executar={estado.executar}
      />
      <fieldset disabled={estado.carregando || estado.salvando || Boolean(estado.erro)}>
        {gestor && ['NOVA', 'ATRIBUIDA'].includes(item.situacao) && (
          <form
            className="formulario-tratamento-nc"
            onSubmit={(evento) => {
              evento.preventDefault()
              void estado.executar(() =>
                tratamentoCentral.atribuir(
                  item.id,
                  central.versao,
                  responsavel || central.responsavelId || '',
                  instanteNoFuso(prazo),
                ),
              )
            }}
          >
            <label>
              Responsável
              <select
                required
                value={responsavel || central.responsavelId || ''}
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
                    justificativa,
                    arquivo,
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
              <label>
                Foto da correção
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={(evento) => definirArquivo(evento.target.files?.[0])}
                />
              </label>
              <label>
                Justificativa de impossibilidade da foto
                <textarea
                  maxLength={4000}
                  required={!arquivo && ['ALTA', 'CRITICA'].includes(item.criticidade)}
                  value={justificativa}
                  onChange={(evento) => definirJustificativa(evento.target.value)}
                />
              </label>
              <p>
                NC alta/crítica exige foto ou justificativa para avaliação do gestor. A submissão
                preserva o material deste ciclo.
              </p>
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
      {Boolean(central.ciclos?.length) && (
        <section aria-label="Tentativas de correção" className="historico-nao-conformidade">
          <h4>Tentativas de correção</h4>
          <ol>
            {central.ciclos?.map((ciclo) => (
              <li key={ciclo.id}>
                <h5>Ciclo {ciclo.numero}</h5>
                {ciclo.acoes.map((acao) => (
                  <div key={acao.id}>
                    <p>{acao.descricao}</p>
                    <p>
                      {acao.executor} ·{' '}
                      <time dateTime={acao.conclusao}>
                        {new Date(acao.conclusao).toLocaleString('pt-BR', {
                          timeZone: 'America/Recife',
                        })}
                      </time>
                    </p>
                  </div>
                ))}
                {ciclo.justificativa && <p>Justificativa sem foto: {ciclo.justificativa}</p>}
                <EvidenciasCorrecao ncId={item.id} arquivos={ciclo.evidencias} />
                {ciclo.decisao ? (
                  <p>
                    {ciclo.decisao.resultado === 'APPROVED' ? 'Aprovado' : 'Reprovado'} por{' '}
                    {ciclo.decisao.verificador} · {ciclo.decisao.observacao} ·{' '}
                    <time dateTime={ciclo.decisao.instante}>
                      {new Date(ciclo.decisao.instante).toLocaleString('pt-BR', {
                        timeZone: 'America/Recife',
                      })}
                    </time>
                  </p>
                ) : (
                  <p>Aguardando verificação independente.</p>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}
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
