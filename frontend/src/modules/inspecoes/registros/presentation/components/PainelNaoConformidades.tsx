import '../../../../../components/status/selos-operacionais.css'
import { IconeEquipamento } from '../../../../../components/Icone'
import { CardResize } from '../../../../../components/layout/CardResize'
import { AbasDeslizantes } from '../../../../../components/navigation/AbasDeslizantes'
import type { SituacaoNaoConformidade, useInspecoes } from '../hooks/useInspecoes'
import { rotulosCriticidade, rotulosNaoConformidade } from '../hooks/useInspecoes'
import { filtrosNaoConformidade } from './opcoes'
import { TratamentoCentral } from '../../../ocorrencias/presentation/components/TratamentoCentral'

export function PainelNaoConformidades({ estado }: { estado: ReturnType<typeof useInspecoes> }) {
  const {
    naoConformidadesVisiveis,
    termoNaoConformidade,
    definirTermoNaoConformidade,
    filtroNaoConformidade,
    definirFiltroNaoConformidade,
    contagensNC,
    erroTratamento,
    idExpandido,
    definirIdExpandido,
    atualizarTratamento,
    encaminharAutoridade,
  } = estado
  return (
    <section
      id="painel-nao-conformidades"
      className="painel-aba-inspecoes"
      role="tabpanel"
      aria-labelledby="aba-nao-conformidades"
    >
      <div className="resumo-nao-conformidades" aria-label="Resumo de não conformidades da frente">
        <article>
          <span>Registros</span>
          <strong>{contagensNC.total}</strong>
        </article>
        <article>
          <span>Em aberto</span>
          <strong>{contagensNC.abertas}</strong>
        </article>
        <article className={contagensNC.criticas ? 'resumo-critico' : ''}>
          <span>Críticas abertas</span>
          <strong>{contagensNC.criticas}</strong>
        </article>
      </div>

      <p className="nota-seguranca-inspecoes" role="note">
        <strong>Possível impedimento de uso:</strong> encaminhe a ocorrência à autoridade
        responsável. O registro desta tela não libera o equipamento nem substitui o procedimento de
        segurança aprovado.
      </p>

      <section
        className="painel-lista-inspecoes panel"
        aria-label="Tratamento de não conformidades"
      >
        <div className="cabecalho-lista-inspecoes">
          <div>
            <h2>Tratamento de não conformidades</h2>
            <p>Origem, responsável, prazo, ações corretivas e verificação.</p>
          </div>
          <label className="busca-inspecoes">
            <span aria-hidden="true">⌕</span>
            <input
              value={termoNaoConformidade}
              onChange={(evento) => definirTermoNaoConformidade(evento.target.value)}
              placeholder="Buscar equipamento, item ou defeito..."
              aria-label="Buscar não conformidades"
            />
          </label>
        </div>
        <AbasDeslizantes
          filtro
          className="filtros-operacao"
          rotulo="Filtrar não conformidades por situação"
          valor={filtroNaoConformidade}
          aoAlterar={(valor) =>
            definirFiltroNaoConformidade(valor as 'TODAS' | SituacaoNaoConformidade)
          }
          opcoes={filtrosNaoConformidade.map((item) => ({
            valor: item.valor,
            rotulo: item.rotulo,
          }))}
        />

        {!estado.demonstracao && (
          <div className="filtros-ocorrencias-grade">
            <label>
              NCs abertas desde
              <input
                type="date"
                value={estado.inicioNC}
                onChange={(e) => estado.definirPeriodoNC('inicioNC', e.target.value)}
              />
            </label>
            <label>
              NCs abertas até
              <input
                type="date"
                value={estado.fimNC}
                onChange={(e) => estado.definirPeriodoNC('fimNC', e.target.value)}
              />
            </label>
          </div>
        )}
        {estado.consultaNCPendente && <p role="status">Consultando não conformidades…</p>}
        {estado.erroConsultaNC && <p role="alert">{estado.erroConsultaNC}</p>}
        {naoConformidadesVisiveis.length ? (
          <div className="lista-nao-conformidades">
            {naoConformidadesVisiveis.map((item) => {
              const expandido = idExpandido === item.id
              return (
                <article
                  className={`cartao-nao-conformidade ${item.podeImpedirUso ? 'pode-impedir-uso' : ''}`}
                  key={item.id}
                >
                  <div className="cabecalho-nao-conformidade">
                    <div className="identidade-nao-conformidade">
                      <span className="codigo-inspecao">{item.codigo}</span>
                      <span
                        className={`selo-criticidade criticidade-${item.criticidade.toLowerCase()}`}
                      >
                        {rotulosCriticidade[item.criticidade]}
                      </span>
                      <span
                        className={`selo-inspecao estado-nc estado-${item.situacao.toLowerCase()}`}
                      >
                        {rotulosNaoConformidade[item.situacao]}
                      </span>
                    </div>
                    <h3 className="identidade-frota">
                      <IconeEquipamento />
                      <span>
                        {item.frota} {item.equipamento}
                      </span>
                    </h3>
                    <p>
                      {item.item}. {item.descricao}
                    </p>
                    {item.podeImpedirUso && (
                      <p className="alerta-impedimento">
                        <strong>Atenção:</strong> possível impedimento de uso; encaminhamento à
                        autoridade responsável é necessário.
                      </p>
                    )}
                  </div>

                  <dl className="detalhes-nao-conformidade">
                    <div>
                      <dt>Inspeção de origem</dt>
                      <dd>{item.inspecaoCodigo}</dd>
                    </div>
                    <div>
                      <dt>Componente / defeito</dt>
                      <dd>
                        {item.componente} {item.tipoDefeito}
                      </dd>
                    </div>
                    <div>
                      <dt>Responsável</dt>
                      <dd>{item.responsavel || 'Não atribuído'}</dd>
                    </div>
                    <div>
                      <dt>Prazo</dt>
                      <dd>{item.prazo || 'Não definido'}</dd>
                    </div>
                  </dl>

                  <div className="rodape-cartao-nao-conformidade">
                    <span className="evidencia-origem">
                      Evidência de origem: {item.evidenciaOrigem}
                    </span>
                    <button
                      type="button"
                      className="botao-detalhes-nc"
                      aria-expanded={expandido}
                      onClick={() => definirIdExpandido(expandido ? undefined : item.id)}
                    >
                      {expandido ? 'Fechar tratamento' : 'Tratar ocorrência'}
                    </button>
                  </div>

                  <CardResize>
                    {expandido && !estado.demonstracao && (
                      <TratamentoCentral
                        inicial={item}
                        aoAtualizar={estado.atualizarRegistroCentral}
                      />
                    )}
                    {expandido && estado.demonstracao && (
                      <div className="detalhe-tratamento-nc">
                        {item.podeImpedirUso && (
                          <div className="encaminhamento-autoridade">
                            <div>
                              <strong>Encaminhamento de segurança</strong>
                              <span>Responsável pela avaliação operacional.</span>
                            </div>
                            <button
                              type="button"
                              className="button secondary"
                              disabled={item.encaminhadaAutoridade}
                              onClick={() => encaminharAutoridade(item.id)}
                            >
                              {item.encaminhadaAutoridade
                                ? 'Encaminhamento registrado'
                                : 'Registrar encaminhamento'}
                            </button>
                          </div>
                        )}

                        <form
                          className="formulario-tratamento-nc"
                          onSubmit={(evento) => {
                            evento.preventDefault()
                            const dados = new FormData(evento.currentTarget)
                            atualizarTratamento(item.id, {
                              responsavel: String(dados.get('responsavel') ?? '').trim(),
                              prazo: String(dados.get('prazo') ?? '').trim(),
                              situacao: String(dados.get('situacao')) as SituacaoNaoConformidade,
                              acaoCorretiva: String(dados.get('acaoCorretiva') ?? ''),
                              evidenciaPosterior: String(dados.get('evidenciaPosterior') ?? ''),
                              correcaoVerificada: dados.get('correcaoVerificada') === 'on',
                            })
                          }}
                        >
                          <label>
                            Responsável
                            <input
                              name="responsavel"
                              defaultValue={item.responsavel}
                              placeholder="Nome do responsável"
                            />
                          </label>
                          <label>
                            Prazo
                            <input
                              name="prazo"
                              defaultValue={item.prazo}
                              placeholder="Ex.: 24/11/2026, 14:00"
                            />
                          </label>
                          <label>
                            Situação
                            <select name="situacao" defaultValue={item.situacao}>
                              {Object.entries(rotulosNaoConformidade).map(([valor, rotulo]) => (
                                <option key={valor} value={valor}>
                                  {rotulo}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="campo-amplo-nc">
                            Ação corretiva
                            <textarea
                              name="acaoCorretiva"
                              defaultValue={item.acaoCorretiva}
                              rows={3}
                              placeholder="Descreva a ação realizada ou planejada."
                            />
                          </label>
                          <label className="campo-amplo-nc">
                            Referência da evidência posterior
                            <input
                              name="evidenciaPosterior"
                              defaultValue={item.evidenciaPosterior}
                              placeholder="Informe o nome ou referência do arquivo anexado"
                            />
                          </label>
                          <label className="verificacao-correcao">
                            <input
                              type="checkbox"
                              name="correcaoVerificada"
                              defaultChecked={item.correcaoVerificada}
                              disabled={!item.verificacaoExigida}
                            />
                            {item.verificacaoExigida
                              ? 'Correção verificada (obrigatória para concluir)'
                              : 'Esta ocorrência não exige verificação adicional'}
                          </label>
                          {erroTratamento && (
                            <p className="erro-tratamento-nc t-erro-formulario" role="alert">
                              {erroTratamento}
                            </p>
                          )}
                          <button type="submit" className="button primary">
                            Salvar tratamento
                          </button>
                        </form>

                        <section
                          className="historico-nao-conformidade"
                          aria-label={`Histórico de ${item.codigo}`}
                        >
                          <h4>Histórico de alterações</h4>
                          <ol>
                            {[...item.historico].reverse().map((evento) => (
                              <li key={evento.id}>
                                <span>
                                  {evento.quando} {evento.ator}
                                </span>
                                <p>{evento.evento}</p>
                              </li>
                            ))}
                          </ol>
                        </section>
                      </div>
                    )}
                  </CardResize>
                </article>
              )
            })}
          </div>
        ) : (
          <div className="vazio-inspecoes">
            <strong>Nenhuma não conformidade encontrada</strong>
            <span>Ajuste a busca ou selecione outra situação.</span>
          </div>
        )}
      </section>
    </section>
  )
}
