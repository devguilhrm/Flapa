import { useState } from 'react'
import { Icone } from '../../../../../components/Icone'
import { AccordionSelect } from '../../../../../components/forms/AccordionSelect'
import { Recolhivel } from '../../../../../components/layout/Recolhivel'
import { consultarConfiabilidade } from '../../../../../app/composicao/indicadores'
import type { MetricaConfiabilidade } from '../../domain/dados'
import { indicadores, mostrarMetrica, mostrarPeriodo } from '../indicadores'
import '../styles/PainelConfiabilidade.css'
import { CurvaConfiabilidade } from './CurvaConfiabilidade'
import { GraficoConfiabilidade } from './GraficoConfiabilidade'

export function PainelConfiabilidade({
  equipamentoSelecionado,
  aoSelecionarEquipamento,
}: { equipamentoSelecionado?: string; aoSelecionarEquipamento?: (valor: string) => void } = {}) {
  const [equipamentoLocal, definirEquipamentoLocal] = useState('')
  const equipamento = equipamentoSelecionado ?? equipamentoLocal
  const definirEquipamento = aoSelecionarEquipamento ?? definirEquipamentoLocal
  const [metrica, definirMetrica] = useState<MetricaConfiabilidade>('disponibilidade')
  const [periodoSelecionado, definirPeriodoSelecionado] = useState<string | null>(null)
  const [inspecaoSolicitada, solicitarInspecao] = useState<{ periodo: string } | null>(null)
  const { equipamentos, serie, total } = consultarConfiabilidade(equipamento)
  const periodo = serie.length
    ? `${mostrarPeriodo(serie[0].periodo)} a ${mostrarPeriodo(serie[serie.length - 1].periodo)}`
    : 'Sem período'
  const mesSelecionado = serie.find((item) => item.periodo === periodoSelecionado) ?? serie.at(-1)
  const indiceSelecionado = serie.findIndex((item) => item === mesSelecionado)

  function navegarMes(periodo: string) {
    definirPeriodoSelecionado(periodo)
    solicitarInspecao({ periodo })
  }

  return (
    <>
      <section
        className="manutencao-secao confiabilidade-secao"
        aria-labelledby="confiabilidade-titulo"
      >
        <div className="confiabilidade-painel">
          <div className="manutencao-secao-cabecalho">
            <div>
              <h2 id="confiabilidade-titulo" className="radar-titulo-icone">
                <Icone nome="grafico" tamanho={24} />
                MTBF, MTTR e disponibilidade
              </h2>
            </div>
            <p className="confiabilidade-periodo">
              {periodo} · {total.falhasResolvidas} falhas resolvidas
            </p>
          </div>
          <div className="confiabilidade-controles">
            <div>
              <div className="radar-titulo-detalhes">
                <h3>Indicadores de confiabilidade</h3>
                <Recolhivel classe="radar-info" titulo="Fórmulas e origem" nome="Fórmulas e origem">
                  {indicadores.map((item) => (
                    <p key={item.chave}>
                      <strong>{item.nome}:</strong> {item.formula}
                    </p>
                  ))}
                  <p>
                    Amostra demonstrativa de janeiro a junho de 2026. A disponibilidade considera
                    operação e reparos corretivos; exclui paradas planejadas.
                  </p>
                </Recolhivel>
              </div>
            </div>
            {equipamentoSelecionado === undefined && (
              <label>
                Equipamento
                <select
                  value={equipamento}
                  onChange={(evento) => definirEquipamento(evento.target.value)}
                >
                  <option value="">Toda a amostra</option>
                  {equipamentos.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <div className="confiabilidade-indicadores">
            {indicadores.map((item) => (
              <button
                className="confiabilidade-indicador"
                data-metrica={item.chave}
                type="button"
                aria-pressed={metrica === item.chave}
                onClick={() => definirMetrica(item.chave)}
                key={item.chave}
              >
                <span className="radar-indicador-rotulo">
                  <Icone
                    nome={
                      item.chave === 'mtbf'
                        ? 'relogio'
                        : item.chave === 'mttr'
                          ? 'configuracoes'
                          : 'manutencao'
                    }
                    tamanho={18}
                  />
                  {item.nome}
                </span>
                <strong>{mostrarMetrica(total[item.chave], item.chave)}</strong>
              </button>
            ))}
          </div>
          <div className="confiabilidade-tendencia">
            <div className="confiabilidade-tendencia-cabecalho">
              <div>
                <h4 className="radar-titulo-icone">
                  <Icone nome="calendario" tamanho={20} />
                  Evolução mensal · três indicadores
                </h4>
                <p>Selecione uma curva ou um mês para conferir os valores da amostra.</p>
              </div>
              <div className="confiabilidade-filtro-equipamento">
                <span>
                  {equipamento || 'Toda a amostra'} · {periodo}
                </span>
                {equipamentoSelecionado !== undefined && (
                  <AccordionSelect
                    label="Equipamento da evolução mensal"
                    searchable
                    emptyLabel="Todos os equipamentos"
                    value={equipamento}
                    options={equipamentos}
                    onChange={definirEquipamento}
                  />
                )}
              </div>
            </div>
            <GraficoConfiabilidade
              serie={serie}
              metrica={metrica}
              equipamento={equipamento}
              selecionarMetrica={definirMetrica}
              aoSelecionarPeriodo={definirPeriodoSelecionado}
              inspecaoSolicitada={inspecaoSolicitada}
            />
            {mesSelecionado && (
              <div className="confiabilidade-periodo-detalhe" role="status">
                <div className="confiabilidade-mes-navegacao">
                  <button
                    type="button"
                    aria-label="Mês anterior"
                    disabled={indiceSelecionado <= 0}
                    onClick={() => navegarMes(serie[indiceSelecionado - 1].periodo)}
                  >
                    ‹
                  </button>
                  <strong key={`periodo-${mesSelecionado.periodo}`}>
                    {mostrarPeriodo(mesSelecionado.periodo)}
                  </strong>
                  <button
                    type="button"
                    aria-label="Próximo mês"
                    disabled={indiceSelecionado >= serie.length - 1}
                    onClick={() => navegarMes(serie[indiceSelecionado + 1].periodo)}
                  >
                    ›
                  </button>
                </div>
                <span key={`valores-${mesSelecionado.periodo}`}>
                  {mesSelecionado.falhasResolvidas} falhas resolvidas ·{' '}
                  {mesSelecionado.horasOperacao.toLocaleString('pt-BR')} h de operação ·{' '}
                  {mesSelecionado.horasReparo.toLocaleString('pt-BR')} h de reparo
                </span>
              </div>
            )}
          </div>

          <details className="confiabilidade-detalhes">
            <summary>Consultar valores por mês</summary>
            <div className="confiabilidade-tabela-rolagem">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Mês</th>
                    <th scope="col">Falhas</th>
                    <th scope="col">Operação</th>
                    <th scope="col">Reparo</th>
                    <th scope="col">MTBF</th>
                    <th scope="col">MTTR</th>
                    <th scope="col">Disponibilidade</th>
                  </tr>
                </thead>
                <tbody>
                  {serie.map((item) => (
                    <tr
                      key={item.periodo}
                      data-selecionado={mesSelecionado?.periodo === item.periodo}
                    >
                      <th scope="row">{mostrarPeriodo(item.periodo)}</th>
                      <td>{item.falhasResolvidas}</td>
                      <td>{item.horasOperacao.toLocaleString('pt-BR')} h</td>
                      <td>{item.horasReparo.toLocaleString('pt-BR')} h</td>
                      <td>{mostrarMetrica(item.mtbf, 'mtbf')}</td>
                      <td>{mostrarMetrica(item.mttr, 'mttr')}</td>
                      <td>{mostrarMetrica(item.disponibilidade, 'disponibilidade')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </div>
      </section>
      <CurvaConfiabilidade
        mtbf={total.mtbf}
        equipamento={equipamento}
        equipamentos={equipamentos}
        selecionarEquipamento={definirEquipamento}
        mostrarFiltroEquipamento={equipamentoSelecionado === undefined}
      />
    </>
  )
}
