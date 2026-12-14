import { useLayoutEffect, useRef, useState, type ChangeEvent } from 'react'
import check from '../../../../../assets/inspecao-campo/imgCheck2.svg'
import { CardResize } from '../../../../../components/layout/CardResize'
import { AbasDeslizantes } from '../../../../../components/navigation/AbasDeslizantes'
import type {
  CondicaoResposta,
  GrupoChecklist,
  RespostaChecklist,
} from '../../../preenchimento/domain/dados'
import { estadoGrupo } from '../../../preenchimento/domain/estado-grupo'
import { evidenciasDaResposta } from '../../domain/evidencias'
import { ImagemEvidencia } from './ImagemEvidencia'
import type { ImagemEvidencia as ImagemRecebida } from '../../domain/evidencias'
import { RemocaoEvidencia } from './RemocaoEvidencia'

const rotulos: Record<CondicaoResposta, string> = {
  CONFORME: 'Conforme',
  NAO_CONFORME: 'Não conforme',
  NAO_APLICAVEL: 'Não aplicável',
}
export function FormularioChecklist({
  grupos,
  respostas,
  atualizar,
  anexar,
  removerEvidencia,
  consultarEvidencia,
  evidenciaOcupada = false,
  editavel = true,
  pendencias = {},
  observacaoRotulo = 'Observação necessária',
}: {
  grupos: GrupoChecklist[]
  respostas: Record<string, RespostaChecklist>
  atualizar: (id: string, alteracao: Partial<RespostaChecklist>) => void
  anexar: (id: string, evento: ChangeEvent<HTMLInputElement>) => void
  consultarEvidencia?: (item: string, id: string, signal: AbortSignal) => Promise<ImagemRecebida>
  removerEvidencia?: (item: string, evidencia: string, motivo: string) => Promise<boolean>
  evidenciaOcupada?: boolean
  editavel?: boolean
  pendencias?: Record<string, string[]>
  observacaoRotulo?: string
}) {
  const [grupoAtivo, definirGrupoAtivo] = useState(grupos[0]?.id ?? '')
  const camposEvidencia = useRef(new Map<string, HTMLInputElement>())
  const remocaoSolicitada = useRef<{ item: string; evidencia: string } | null>(null)
  useLayoutEffect(() => {
    const retirada = remocaoSolicitada.current
    if (
      !retirada ||
      evidenciaOcupada ||
      evidenciasDaResposta(respostas[retirada.item] ?? { observacao: '' }).some(
        (arquivo) => arquivo.id === retirada.evidencia,
      )
    )
      return
    camposEvidencia.current.get(retirada.item)?.focus()
    remocaoSolicitada.current = null
  }, [respostas, evidenciaOcupada])
  function referenciarCampo(item: string, campo: HTMLInputElement | null) {
    if (campo) camposEvidencia.current.set(item, campo)
    else camposEvidencia.current.delete(item)
  }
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
                              ref={(campo) => referenciarCampo(item.id, campo)}
                              type="file"
                              accept="image/png,image/jpeg"
                              disabled={!editavel || evidenciaOcupada}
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
                              ref={(campo) => referenciarCampo(item.id, campo)}
                              type="file"
                              accept="image/png,image/jpeg"
                              disabled={!editavel || evidenciaOcupada}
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
                    {consultarEvidencia &&
                      evidenciasDaResposta(resposta).map((arquivo) => (
                        <ImagemEvidencia
                          key={arquivo.id}
                          arquivo={arquivo}
                          consultar={(signal) => consultarEvidencia(item.id, arquivo.id, signal)}
                        />
                      ))}
                    {editavel &&
                      removerEvidencia &&
                      evidenciasDaResposta(resposta).map((arquivo) => (
                        <RemocaoEvidencia
                          key={arquivo.id}
                          arquivo={arquivo}
                          ocupado={evidenciaOcupada}
                          remover={async (id, motivo) => {
                            remocaoSolicitada.current = { item: item.id, evidencia: id }
                            const retirada = await removerEvidencia(item.id, id, motivo)
                            if (!retirada) remocaoSolicitada.current = null
                            return retirada
                          }}
                        />
                      ))}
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
