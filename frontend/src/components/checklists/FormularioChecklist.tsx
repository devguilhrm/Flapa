import { useState, type ChangeEvent } from 'react'
import type {
  CondicaoResposta,
  GrupoChecklist,
  RespostaChecklist,
} from '../../models/checklistsModel'
import { AbasDeslizantes } from '../navigation/AbasDeslizantes'
import { CardResize } from '../layout/CardResize'
import check from '../../assets/inspecao-campo/imgCheck2.svg'

const rotulos: Record<CondicaoResposta, string> = {
  CONFORME: 'Conforme',
  NAO_CONFORME: 'Não conforme',
  NAO_APLICAVEL: 'Não aplicável',
}
function estadoGrupo(grupo: GrupoChecklist, respostas: Record<string, RespostaChecklist>) {
  const condicoes = grupo.itens
    .map((item) => respostas[item.id]?.condicao)
    .filter((condicao): condicao is CondicaoResposta => Boolean(condicao))
  if (!condicoes.length) return 'pendente'
  if (condicoes.includes('NAO_CONFORME')) return 'nao-conforme'
  if (
    condicoes.length === grupo.itens.length &&
    condicoes.every((condicao) => condicao === 'CONFORME')
  )
    return 'conforme'
  if (
    condicoes.length === grupo.itens.length &&
    condicoes.every((condicao) => condicao === 'NAO_APLICAVEL')
  )
    return 'nao-aplicavel'
  return 'parcial'
}

export function FormularioChecklist({
  grupos,
  respostas,
  atualizar,
  anexar,
  editavel = true,
  pendencias = {},
  observacaoRotulo = 'Observação necessária',
}: {
  grupos: GrupoChecklist[]
  respostas: Record<string, RespostaChecklist>
  atualizar: (id: string, alteracao: Partial<RespostaChecklist>) => void
  anexar: (id: string, evento: ChangeEvent<HTMLInputElement>) => void
  editavel?: boolean
  pendencias?: Record<string, string[]>
  observacaoRotulo?: string
}) {
  const [grupoAtivo, definirGrupoAtivo] = useState(grupos[0]?.id ?? '')
  const ativo = grupos.some((grupo) => grupo.id === grupoAtivo) ? grupoAtivo : grupos[0]?.id
  return (
    <div className="formulario-checklist-campo">
      <AbasDeslizantes
        className={`abas-checklist${grupos.length % 2 === 0 ? ' abas-checklist-par' : ''}`}
        valor={ativo ?? ''}
        aoAlterar={definirGrupoAtivo}
        rotulo="Grupos do checklist"
        opcoes={grupos.map((grupo, indice) => ({
          valor: grupo.id,
          estado: estadoGrupo(grupo, respostas),
          rotulo: (
            <span className="grupo-tab-rotulo">
              <span className="indice-aba">{String(indice + 1).padStart(2, '0')}</span>
              <span>{grupo.titulo}</span>
            </span>
          ),
          id: `aba-grupo-${grupo.id}`,
          painel: `grupo-${grupo.id}`,
        }))}
      />
      <CardResize>
        <div className="grupos-checklist">
          {grupos.map((grupo, indice) => (
            <section
              id={`grupo-${grupo.id}`}
              role="tabpanel"
              aria-labelledby={`aba-grupo-${grupo.id}`}
              hidden={ativo !== grupo.id}
              className="grupo-checklist panel"
              key={grupo.id}
            >
              <header>
                <span className="numero-grupo">{String(indice + 1).padStart(2, '0')}</span>
                <h2>{grupo.titulo}</h2>
                <span className="contagem-grupo">
                  {grupo.itens.filter((item) => respostas[item.id]?.condicao).length}/
                  {grupo.itens.length}
                </span>
              </header>
              {grupo.itens.map((item, itemIndice) => {
                const resposta = respostas[item.id] ?? { observacao: '' }
                return (
                  <article className="item-checklist" key={item.id}>
                    <div className="item-conteudo">
                      <div className="item-checklist-titulo">
                        <h3>
                          {String(itemIndice + 1).padStart(2, '0')} {item.descricao}
                        </h3>
                        {item.obrigatorio && <span className="selo-obrigatorio">Obrigatório</span>}
                      </div>
                      <p>{item.instrucao}</p>
                    </div>
                    <fieldset className="respostas-item" disabled={!editavel}>
                      <legend className="visually-hidden">Resposta para {item.codigo}</legend>
                      {(
                        [
                          'CONFORME',
                          'NAO_CONFORME',
                          ...(item.permiteNa ? ['NAO_APLICAVEL'] : []),
                        ] as CondicaoResposta[]
                      ).map((condicao) => (
                        <label
                          className={`opcao-resposta${resposta.condicao === condicao ? ` selecionada ${condicao.toLowerCase()}` : ''}`}
                          key={condicao}
                        >
                          <input
                            type="radio"
                            name={`resposta-${item.id}`}
                            checked={resposta.condicao === condicao}
                            onClick={() => {
                              if (resposta.condicao === condicao)
                                atualizar(item.id, { condicao: undefined })
                            }}
                            onChange={() => atualizar(item.id, { condicao })}
                          />
                          {resposta.condicao === condicao && condicao !== 'NAO_APLICAVEL' && (
                            <img src={check} alt="" width="16" height="16" />
                          )}
                          <span>{rotulos[condicao]}</span>
                        </label>
                      ))}
                    </fieldset>
                    <CardResize className="checklist-ocorrencia-resize">
                      {(resposta.condicao === 'CONFORME' ||
                        resposta.condicao === 'NAO_APLICAVEL') && (
                        <div className="detalhes-resposta detalhes-conforme">
                          <label className="campo-observacao">
                            {resposta.condicao === 'NAO_APLICAVEL'
                              ? 'Observação obrigatória'
                              : 'Observação (opcional)'}
                            <textarea
                              required={resposta.condicao === 'NAO_APLICAVEL'}
                              value={resposta.observacao}
                              disabled={!editavel}
                              onChange={(evento) =>
                                atualizar(item.id, { observacao: evento.target.value })
                              }
                              rows={2}
                              placeholder={
                                resposta.condicao === 'NAO_APLICAVEL'
                                  ? 'Explique por que este item não se aplica'
                                  : 'Acrescente uma observação, se necessário'
                              }
                            />
                          </label>
                          <label className="campo-evidencia">
                            Anexar evidência (opcional)
                            <input
                              type="file"
                              accept="image/*,video/*"
                              disabled={!editavel}
                              onChange={(evento) => anexar(item.id, evento)}
                            />
                          </label>
                          {resposta.evidenciaNome && (
                            <span className="nome-evidencia">
                              Arquivo selecionado: {resposta.evidenciaNome}
                            </span>
                          )}
                          {pendencias[item.id]?.map((pendencia) => (
                            <span className="pendencia-checklist" key={pendencia}>
                              {pendencia}
                            </span>
                          ))}
                        </div>
                      )}
                      {resposta.condicao === 'NAO_CONFORME' && (
                        <div className="detalhes-resposta detalhes-nao-conformidade">
                          {item.exigeObservacaoNc && (
                            <label className="campo-observacao">
                              {observacaoRotulo}
                              <textarea
                                value={resposta.observacao}
                                disabled={!editavel}
                                onChange={(evento) =>
                                  atualizar(item.id, { observacao: evento.target.value })
                                }
                                rows={3}
                                placeholder="Descreva o problema encontrado"
                              />
                            </label>
                          )}
                          <label className="campo-evidencia">
                            {item.exigeEvidenciaNc
                              ? 'Anexar evidência obrigatória'
                              : 'Anexar evidência'}
                            <input
                              type="file"
                              accept="image/*,video/*"
                              disabled={!editavel}
                              onChange={(evento) => anexar(item.id, evento)}
                            />
                          </label>
                          {resposta.evidenciaNome && (
                            <span className="nome-evidencia">
                              Arquivo selecionado: {resposta.evidenciaNome}
                            </span>
                          )}
                          {pendencias[item.id]?.map((pendencia) => (
                            <span className="pendencia-checklist" key={pendencia}>
                              {pendencia}
                            </span>
                          ))}
                        </div>
                      )}
                    </CardResize>
                  </article>
                )
              })}
            </section>
          ))}
        </div>
      </CardResize>
    </div>
  )
}
