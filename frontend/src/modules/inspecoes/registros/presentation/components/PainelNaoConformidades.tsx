import '../../../../../components/status/selos-operacionais.css'
import { Icone, IconeEquipamento } from '../../../../../components/Icone'
import { CardResize } from '../../../../../components/layout/CardResize'
import { AbasDeslizantes } from '../../../../../components/navigation/AbasDeslizantes'
import type { SituacaoNaoConformidade } from '../../../ocorrencias/domain/dados'
import type { useInspecoes } from '../hooks/useInspecoes'
import { rotulosCriticidade, rotulosNaoConformidade } from '../../domain/consulta'
import { useRolagemFiltros } from '../hooks/useRolagemFiltros'
import { ResumoNaoConformidades } from './ResumoNaoConformidades'
import { FiltrosConsulta } from './FiltrosConsulta'
import { DetalhesRegistro } from './DetalhesRegistro'
import { filtrosNaoConformidade } from './opcoes'
import { TratamentoCentral } from '../../../ocorrencias/presentation/components/TratamentoCentral'
import { TratamentoNaoConformidade } from './TratamentoNaoConformidade'
import { RegistroDeslizavel } from './RegistroDeslizavel'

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
  const {
    filtrosNaoConformidade: criterios,
    definirFiltrosNaoConformidade,
    opcoesEquipamentosOcorrencias,
    temFiltrosNaoConformidade,
    limparFiltrosNaoConformidade,
  } = estado
  const painel = useRolagemFiltros(
    JSON.stringify([termoNaoConformidade, filtroNaoConformidade, criterios]),
  )
  return (
    <section
      id="painel-nao-conformidades"
      ref={painel}
      className="painel-aba-inspecoes"
      role="tabpanel"
      aria-labelledby="aba-nao-conformidades"
    >
      {estado.carregando && <p role="status">Carregando não conformidades centrais…</p>}
      {estado.erroConsulta && (
        <div role="alert">
          {estado.erroConsulta}
          <button onClick={estado.recarregar}>Tentar novamente</button>
        </div>
      )}
      {estado.consultaNCPendente && <p role="status">Consultando não conformidades…</p>}
      {estado.erroConsultaNC && <p role="alert">{estado.erroConsultaNC}</p>}
      <section
        className="painel-lista-inspecoes panel"
        aria-label="Tratamento de não conformidades"
      >
        <div className="cabecalho-lista-inspecoes">
          <div>
            <h2>Tratamento de não conformidades</h2>
            <p>Origem, responsável, prazo, ações corretivas e verificação.</p>
          </div>
        </div>
        <ResumoNaoConformidades {...contagensNC} />

        <div className="controles-consulta-inspecoes">
          <label className="busca-inspecoes">
            <Icone nome="busca" tamanho={19} />
            <input
              type="search"
              value={termoNaoConformidade}
              onChange={(evento) => definirTermoNaoConformidade(evento.target.value)}
              placeholder="Buscar equipamento, item ou defeito..."
              aria-label="Buscar não conformidades"
            />
          </label>
        </div>
        <AbasDeslizantes
          deslizar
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

        <FiltrosConsulta
          filtros={criterios}
          aoAlterar={definirFiltrosNaoConformidade}
          equipamentos={opcoesEquipamentosOcorrencias}
          rotuloPeriodo="Filtrar não conformidades por período"
        />
        <div className="recorte-inspecoes">
          <span role="status">
            {naoConformidadesVisiveis.length} resultado
            {naoConformidadesVisiveis.length === 1 ? '' : 's'}
          </span>
          {temFiltrosNaoConformidade && (
            <button
              type="button"
              className="botao-limpar-filtros"
              onClick={limparFiltrosNaoConformidade}
            >
              Limpar filtros
            </button>
          )}
        </div>
        {naoConformidadesVisiveis.length ? (
          <div className="lista-nao-conformidades">
            {naoConformidadesVisiveis.map((item) => {
              const expandido = idExpandido === item.id
              return (
                <RegistroDeslizavel
                  key={item.id}
                  codigo={item.codigo}
                  tratamento
                  aoRemover={() => estado.removerRegistro('nao-conformidade', item.id, item.codigo)}
                >
                  <article
                    className={`cartao-nao-conformidade ${item.podeImpedirUso ? 'pode-impedir-uso' : ''}`}
                    key={item.id}
                    data-situacao={item.situacao}
                  >
                    <div className="cabecalho-nao-conformidade">
                      <div className="identidade-nao-conformidade">
                        <span className="codigo-inspecao">
                          <Icone nome="inspecoes" tamanho={15} />
                          {item.codigo}
                        </span>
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
                        <IconeEquipamento
                          categoria={
                            estado.equipamentosOrdens.find(
                              (equipamento) => equipamento.id === item.equipamentoId,
                            )?.categoria
                          }
                        />
                        <span>
                          {item.frota} {item.equipamento}
                        </span>
                      </h3>
                      <p>{item.item}</p>
                    </div>

                    <DetalhesRegistro>
                      <p>{item.descricao}</p>
                      <dl className="detalhes-nao-conformidade">
                        <div>
                          <dt>
                            <Icone nome="inspecoes" tamanho={15} />
                            Inspeção de origem
                          </dt>
                          <dd>{item.inspecaoCodigo}</dd>
                        </div>
                        <div>
                          <dt>
                            <Icone nome="manutencao" tamanho={15} />
                            Componente / defeito
                          </dt>
                          <dd>
                            {item.componente} {item.tipoDefeito}
                          </dd>
                        </div>
                        <div>
                          <dt>
                            <Icone nome="usuario" tamanho={15} />
                            Responsável
                          </dt>
                          <dd>{item.responsavel || 'Não atribuído'}</dd>
                        </div>
                        <div>
                          <dt>
                            <Icone nome="calendario" tamanho={15} />
                            Prazo
                          </dt>
                          <dd>{item.prazo || 'Não definido'}</dd>
                        </div>
                      </dl>

                      <span className="evidencia-origem">
                        Evidência de origem: {item.evidenciaOrigem}
                      </span>
                    </DetalhesRegistro>

                    <div className="rodape-cartao-nao-conformidade">
                      <button
                        type="button"
                        className="botao-detalhes-nc"
                        aria-expanded={expandido}
                        onClick={() => definirIdExpandido(expandido ? undefined : item.id)}
                      >
                        <Icone nome="manutencao" tamanho={16} />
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
                        <TratamentoNaoConformidade
                          item={item}
                          erro={erroTratamento}
                          aoSalvar={atualizarTratamento}
                          aoEncaminhar={encaminharAutoridade}
                        />
                      )}
                    </CardResize>
                  </article>
                </RegistroDeslizavel>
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
