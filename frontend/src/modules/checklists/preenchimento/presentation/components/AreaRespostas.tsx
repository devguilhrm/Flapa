import { useRef, useState, type ChangeEvent } from 'react'
import { Icone } from '../../../../../components/Icone'
import { CardResize } from '../../../../../components/layout/CardResize'
import type { ItemChecklist, RespostaChecklist } from '../../domain/dados'
import { opcoesResposta } from '../opcoes-resposta'

type Props = {
  itens: ItemChecklist[]
  respostas: Record<string, RespostaChecklist>
  pendencias: Record<string, string[]>
  editavel: boolean
  demonstrativo: boolean
  atualizar: (id: string, alteracao: Partial<RespostaChecklist>) => void
  anexar: (id: string, evento: ChangeEvent<HTMLInputElement>) => void
  iniciarNoUltimoItem?: boolean
  mudarGrupo?: (direcao: -1 | 1) => void
}

export function AreaRespostas(props: Props) {
  const [observacoes, mostrarObservacoes] = useState<Record<string, boolean>>({})
  const [indiceAtivo, selecionarItem] = useState(
    props.iniciarNoUltimoItem ? Math.max(0, props.itens.length - 1) : 0,
  )
  const inicioGesto = useRef<{ x: number; y: number } | null>(null)
  function navegar(direcao: -1 | 1) {
    const proximo = indiceAtivo + direcao
    if (proximo >= 0 && proximo < props.itens.length) selecionarItem(proximo)
    else props.mudarGrupo?.(direcao)
  }
  if (!props.itens.length) return <p className="check-empty">Nenhum item pendente neste grupo.</p>
  return (
    <section
      className="check-response-entry"
      aria-label="Perguntas do grupo"
      onTouchStart={(evento) => {
        inicioGesto.current = null
        if (
          evento.touches.length !== 1 ||
          (evento.target instanceof Element &&
            evento.target.closest('input, textarea, select, button, label, a'))
        )
          return
        const toque = evento.touches[0]
        inicioGesto.current = { x: toque.clientX, y: toque.clientY }
      }}
      onTouchCancel={() => {
        inicioGesto.current = null
      }}
      onTouchEnd={(evento) => {
        const inicio = inicioGesto.current
        inicioGesto.current = null
        if (!inicio || evento.touches.length || evento.changedTouches.length !== 1) return
        const toque = evento.changedTouches[0]
        const horizontal = toque.clientX - inicio.x
        const vertical = toque.clientY - inicio.y
        if (Math.abs(horizontal) >= 60 && Math.abs(horizontal) > Math.abs(vertical) * 1.5) {
          navegar(horizontal < 0 ? 1 : -1)
        }
      }}
    >
      <p className="check-mobile-navigation" aria-live="polite">
        Pergunta {indiceAtivo + 1} de {props.itens.length} neste grupo · Deslize para os lados
      </p>
      {props.itens.map((item, indice) => {
        const resposta = props.respostas[item.id]
        const mostrarObservacaoObrigatoria =
          resposta?.condicao === 'NAO_APLICAVEL' ||
          (resposta?.condicao === 'NAO_CONFORME' && item.exigeObservacaoNc)
        const mostrarObservacaoOpcional =
          resposta?.condicao === 'CONFORME' &&
          (observacoes[item.id] ??
            Boolean(resposta.observacao || resposta.evidenciaNome || resposta.evidenciaIds?.length))
        const mostrarAnexo =
          resposta?.condicao === 'NAO_CONFORME' ||
          resposta?.condicao === 'NAO_APLICAVEL' ||
          mostrarObservacaoOpcional
        const anexoObrigatorio = resposta?.condicao === 'NAO_CONFORME' && item.exigeEvidenciaNc
        return (
          <article
            className="check-item"
            key={item.id}
            data-condicao={resposta?.condicao}
            data-ativa={indiceAtivo === indice}
          >
            <div className="check-item-heading">
              <div>
                <h3>
                  <Icone nome="inspecoes" tamanho={19} />
                  {item.descricao}
                </h3>
                <p>
                  <Icone nome="info" tamanho={14} />
                  {item.instrucao}
                </p>
              </div>
              {item.obrigatorio && (
                <span className="check-required">
                  <Icone nome="aviso" tamanho={12} />
                  Obrigatório
                </span>
              )}
            </div>
            <fieldset className="check-answers" disabled={!props.editavel}>
              <legend className="visually-hidden">Resposta para {item.codigo}</legend>
              {opcoesResposta
                .filter((opcao) => opcao.valor !== 'NAO_APLICAVEL' || item.permiteNa)
                .map((opcao) => (
                  <label
                    key={opcao.valor}
                    data-condicao={opcao.valor}
                    data-selecionada={resposta?.condicao === opcao.valor}
                  >
                    <input
                      type="radio"
                      aria-label={opcao.rotulo}
                      name={`resposta-${item.id}`}
                      checked={resposta?.condicao === opcao.valor}
                      onClick={() => {
                        if (resposta?.condicao === opcao.valor) {
                          props.atualizar(item.id, { condicao: undefined })
                        }
                      }}
                      onChange={() => {
                        if (resposta?.condicao !== opcao.valor) {
                          props.atualizar(item.id, { condicao: opcao.valor })
                        }
                      }}
                    />
                    <span className="check-answer-mark" aria-hidden="true">
                      <svg viewBox="0 0 16 16" fill="none">
                        {opcao.valor === 'NAO_CONFORME' ? (
                          <>
                            <path pathLength="1" d="m4 4 8 8" />
                            <path pathLength="1" d="m12 4-8 8" />
                          </>
                        ) : opcao.valor === 'NAO_APLICAVEL' ? (
                          <path pathLength="1" d="M4 8h8" />
                        ) : (
                          <path pathLength="1" d="m3 8 3 3 7-7" />
                        )}
                      </svg>
                    </span>
                    <span>{opcao.rotulo}</span>
                  </label>
                ))}
            </fieldset>
            <CardResize>
              <div className="check-item-details">
                {(mostrarObservacaoObrigatoria || mostrarObservacaoOpcional) && (
                  <label>
                    <span className="check-field-title">
                      <Icone nome="inspecoes" tamanho={15} />
                      {resposta?.condicao === 'NAO_APLICAVEL'
                        ? 'Observação obrigatória'
                        : resposta?.condicao === 'NAO_CONFORME'
                          ? 'Observação necessária'
                          : 'Observação (opcional)'}
                    </span>
                    <textarea
                      id={`observacao-${item.id}`}
                      disabled={!props.editavel}
                      rows={3}
                      required={mostrarObservacaoObrigatoria}
                      value={resposta?.observacao ?? ''}
                      onChange={(evento) =>
                        props.atualizar(item.id, {
                          observacao: evento.target.value,
                        })
                      }
                      placeholder={
                        resposta?.condicao === 'NAO_APLICAVEL'
                          ? 'Explique por que este item não se aplica'
                          : 'Descreva o que você encontrou'
                      }
                    />
                  </label>
                )}
                {mostrarAnexo && (
                  <div className="check-evidence">
                    <label>
                      <span className="check-field-title">
                        <Icone nome="campo" tamanho={15} />
                        {anexoObrigatorio
                          ? 'Anexar evidência obrigatória'
                          : 'Anexar evidência (opcional)'}
                      </span>
                      <input
                        disabled={!props.editavel}
                        type="file"
                        accept="image/*,video/*"
                        onChange={(evento) => props.anexar(item.id, evento)}
                      />
                    </label>
                    {resposta?.evidenciaNome && (
                      <p>Arquivo selecionado: {resposta.evidenciaNome}</p>
                    )}
                    {props.demonstrativo && (
                      <small>
                        Demonstração: somente o nome do arquivo é guardado; o arquivo não é enviado
                        nem armazenado.
                      </small>
                    )}
                  </div>
                )}
                {props.pendencias[item.id]?.map((mensagem) => (
                  <p className="check-pending" key={mensagem}>
                    <Icone nome="info" tamanho={13} />
                    {mensagem}
                  </p>
                ))}
              </div>
            </CardResize>
            <div className="check-item-actions">
              {resposta?.condicao && props.editavel && (
                <button
                  className="check-text-button check-clear-answer"
                  onClick={() => props.atualizar(item.id, { condicao: undefined })}
                >
                  <Icone nome="recolher" tamanho={14} />
                  Limpar resposta
                </button>
              )}
              {resposta?.condicao === 'CONFORME' && props.editavel && (
                <button
                  className={`check-text-button check-add-note${mostrarObservacaoOpcional ? ' check-cancel-note' : ''}`}
                  type="button"
                  aria-expanded={mostrarObservacaoOpcional}
                  aria-controls={mostrarObservacaoOpcional ? `observacao-${item.id}` : undefined}
                  onClick={() =>
                    mostrarObservacoes((atuais) => ({
                      ...atuais,
                      [item.id]: !mostrarObservacaoOpcional,
                    }))
                  }
                >
                  <Icone nome={mostrarObservacaoOpcional ? 'recolher' : 'mais'} tamanho={14} />
                  {mostrarObservacaoOpcional ? 'Cancelar observação' : 'Adicionar observação'}
                </button>
              )}
            </div>
          </article>
        )
      })}
      {props.itens.length > 1 && (
        <nav
          className="check-mobile-navigation check-sequence"
          aria-label="Avançar entre perguntas"
        >
          <button disabled={indiceAtivo === 0} onClick={() => navegar(-1)}>
            Pergunta anterior
          </button>
          <button disabled={indiceAtivo === props.itens.length - 1} onClick={() => navegar(1)}>
            Próxima pergunta
          </button>
        </nav>
      )}
    </section>
  )
}
