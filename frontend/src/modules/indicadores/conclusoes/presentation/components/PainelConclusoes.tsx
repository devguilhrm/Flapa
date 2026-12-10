import { useRef, useState } from 'react'
import { animate, stagger } from 'animejs'
import { AbasDeslizantes } from '../../../../../components/navigation/AbasDeslizantes'
import { CardResize } from '../../../../../components/layout/CardResize'
import { Recolhivel } from '../../../../../components/layout/Recolhivel'
import { FiltroConclusoes } from './FiltroConclusoes'
import type { TipoPeriodoConclusoes } from '../../domain/periodo'
import { useAnimacaoGrafico } from '../../../../../components/hooks/useAnimacaoGrafico'
import type {
  AnaliseConclusoes,
  OcorrenciaConclusoes,
  RegistroConclusoes,
} from '../../domain/dados'
import { agruparConclusoes, correcoesNc } from '../../domain/regras'
import { AnaliseProfunda } from './AnaliseProfunda'
import { GraficoCorrecao } from './GraficoCorrecao'
import { intervaloProfundo } from '../../domain/periodoProfundo'
import '../styles/PainelConclusoes.css'

type Modo = 'conclusoes' | 'geral' | 'nc'
const MOSTRAR_CONSULTA_DIARIA = false

export function PainelConclusoes({
  analise,
  periodo,
  aoMudarPeriodo,
  registros = [],
  ocorrencias = [],
  frente = '',
}: {
  analise: AnaliseConclusoes
  periodo: TipoPeriodoConclusoes
  aoMudarPeriodo: (valor: TipoPeriodoConclusoes) => void
  registros?: RegistroConclusoes[]
  ocorrencias?: OcorrenciaConclusoes[]
  frente?: string
}) {
  const [modo, definirModo] = useState<Modo>('conclusoes')
  const [selecionado, definirSelecionado] = useState<string | null>(null)
  const [realce, definirRealce] = useState<string | null>(null)
  const [profunda, definirProfunda] = useState(false)
  const [mostrarCorrecao, definirMostrarCorrecao] = useState(true)
  const [filtroCorrecao, definirFiltroCorrecao] = useState(() => ({
    ...intervaloProfundo('mes', new Date()),
    categoria: '',
  }))
  const raiz = useRef<HTMLDivElement>(null)
  const grupos =
    modo === 'conclusoes'
      ? analise.pontos.map((item) => ({ ...item, intervalo: item.rotulo }))
      : agruparConclusoes(analise.pontos)
  const semanal = analise.pontos.length > 7 && analise.pontos.length <= 90
  const titulo = 'Conclusões por dia'
  const unidade =
    modo === 'conclusoes' || analise.pontos.length <= 7 ? 'dia' : semanal ? 'semana' : 'intervalo'
  const barras =
    modo === 'conclusoes'
      ? [{ chave: 'valor', nome: 'Concluídas', classe: 'concluidas' }]
      : modo === 'geral'
        ? [
            { chave: 'valor', nome: 'Concluídas', classe: 'concluidas' },
            { chave: 'naoExecutadas', nome: 'Não executadas', classe: 'pendentes' },
            { chave: 'comNc', nome: 'Com NC ou reprovadas', classe: 'com-nc' },
          ]
        : [
            { chave: 'ncIdentificadas', nome: 'NC identificadas', classe: 'com-nc' },
            { chave: 'ncAnalisadas', nome: 'NC analisadas', classe: 'analisadas' },
          ]
  const maior = Math.max(
    1,
    ...grupos.flatMap((grupo) =>
      barras.map((barra) => (grupo[barra.chave as keyof typeof grupo] as number) ?? 0),
    ),
  )
  const escala = Math.max(4, Math.ceil(maior / 4) * 4)
  const ativo = grupos.find((item) => item.dia === (realce ?? selecionado))
  const pico = grupos.reduce<(typeof grupos)[number] | undefined>(
    (atual, item) =>
      !atual ||
      (modo === 'nc' ? item.ncIdentificadas > atual.ncIdentificadas : item.valor > atual.valor)
        ? item
        : atual,
    undefined,
  )
  const existePico = !!pico && (modo === 'nc' ? pico.ncIdentificadas > 0 : pico.valor > 0)
  const percentual = (valor: number | null, total: number) =>
    valor === null ? 'indisponível' : `${total ? Math.round((valor / total) * 100) : 0}%`
  const assinatura = `${modo}:${grupos.map((item) => `${item.dia}:${item.valor}:${item.naoExecutadas}:${item.comNc}:${item.ncIdentificadas}:${item.ncAnalisadas}`).join(',')}`
  useAnimacaoGrafico(raiz, assinatura, (finalizar) => {
    if (!raiz.current?.querySelector('.conclusoes-barra:not([data-zero=true])')) {
      finalizar()
      return
    }
    animate('.conclusoes-barra:not([data-zero=true])', {
      scaleY: [0, 1],
      duration: 700,
      delay: stagger(50),
      ease: 'out(3)',
      onComplete: finalizar,
    })
    animate('.conclusoes-linha', { opacity: [0, 1], duration: 650, ease: 'out(3)' })
  })

  const estatisticas =
    modo === 'conclusoes'
      ? [
          { nome: 'Concluídas', valor: analise.totais.concluidas, tom: 'azul' },
          { nome: `Maior ${unidade}`, valor: pico?.valor ?? 0, tom: 'neutro' },
        ]
      : modo === 'geral'
        ? [
            { nome: 'Concluídas', valor: analise.totais.concluidas, tom: 'azul' },
            {
              nome: 'Agendadas não executadas',
              valor: analise.totais.naoExecutadas ?? '—',
              tom: 'ambar',
            },
            { nome: 'Com NC ou reprovadas', valor: analise.totais.comNc, tom: 'vermelho' },
            {
              nome: 'Taxa de análise de NC',
              valor: analise.totais.taxaAnalise === null ? '—' : `${analise.totais.taxaAnalise}%`,
              tom: 'petroleo',
            },
          ]
        : [
            { nome: 'NC identificadas', valor: analise.totais.ncIdentificadas, tom: 'vermelho' },
            { nome: 'NC analisadas', valor: analise.totais.ncAnalisadas, tom: 'petroleo' },
            {
              nome: 'Aguardando análise',
              valor: analise.totais.ncIdentificadas - analise.totais.ncAnalisadas,
              tom: 'ambar',
            },
            {
              nome: 'Taxa de análise',
              valor: analise.totais.taxaAnalise === null ? '—' : `${analise.totais.taxaAnalise}%`,
              tom: 'petroleo',
            },
          ]

  const caminhoTaxa = grupos
    .reduce((partes, grupo, indice) => {
      if (grupo.taxaAnalise === null) return partes
      const x = ((indice + 0.5) / grupos.length) * 1000
      const y = 257 - (grupo.taxaAnalise / 100) * 250
      const anterior = grupos[indice - 1]?.taxaAnalise
      partes.push(`${indice && anterior !== null ? 'L' : 'M'} ${x} ${y}`)
      return partes
    }, [] as string[])
    .join(' ')
  const pontosTopo = grupos.map((grupo, indice) => ({
    x: ((indice + 0.5) / grupos.length) * 1000,
    y: 260 - ((modo === 'nc' ? grupo.ncIdentificadas : grupo.valor) / escala) * 260,
  }))
  const caminhoTopo = pontosTopo.length
    ? `M ${pontosTopo[0].x} ${pontosTopo[0].y} ` +
      pontosTopo
        .slice(1)
        .map((ponto, indice) => {
          const anterior = pontosTopo[indice]
          const meio = (anterior.x + ponto.x) / 2
          return `Q ${anterior.x} ${anterior.y} ${meio} ${(anterior.y + ponto.y) / 2} `
        })
        .join('') +
      `L ${pontosTopo.at(-1)!.x} ${pontosTopo.at(-1)!.y}`
    : ''

  return (
    <section className="secao-dados panel painel-conclusoes" aria-label={titulo}>
      <header className="secao-dados-cabecalho conclusoes-cabecalho">
        <h2>{titulo}</h2>
      </header>
      <AbasDeslizantes
        rotulo="Visualização das conclusões"
        valor={modo}
        aoAlterar={(valor) => {
          definirModo(valor as Modo)
          definirSelecionado(null)
          definirRealce(null)
        }}
        className="conclusoes-abas"
        opcoes={[
          {
            valor: 'conclusoes',
            rotulo: 'Conclusões',
            id: 'aba-conclusoes',
            painel: 'painel-grafico-conclusoes',
          },
          {
            valor: 'geral',
            rotulo: 'Análise geral',
            id: 'aba-analise-geral',
            painel: 'painel-grafico-conclusoes',
          },
          {
            valor: 'nc',
            rotulo: 'Não conformidades',
            id: 'aba-analise-nc',
            painel: 'painel-grafico-conclusoes',
          },
        ]}
      />
      <FiltroConclusoes periodo={periodo} aoMudar={aoMudarPeriodo} />
      <CardResize className="conclusoes-conteudo">
        <div
          key={`${modo}-${periodo.tipo}-${periodo.inicio}-${periodo.fim}`}
          id="painel-grafico-conclusoes"
          role="tabpanel"
          aria-labelledby={
            modo === 'conclusoes'
              ? 'aba-conclusoes'
              : modo === 'geral'
                ? 'aba-analise-geral'
                : 'aba-analise-nc'
          }
        >
          <div className="conclusoes-estatisticas" data-modo={modo}>
            {estatisticas.map((item) => (
              <div key={item.nome} data-tom={item.tom}>
                <span>{item.nome}</span>
                <strong>{item.valor}</strong>
              </div>
            ))}
          </div>
          <div className="conclusoes-legenda" aria-label="Indicadores do gráfico">
            {barras.map((item) => (
              <span key={item.chave}>
                <i data-serie={item.classe} />
                {item.nome}
              </span>
            ))}
            {modo !== 'conclusoes' && (
              <span>
                <i data-serie="taxa" />
                Taxa de análise de NC
              </span>
            )}
          </div>
          <div className="conclusoes-area" data-profunda={modo === 'nc' && profunda}>
            <div className="conclusoes-grafico-conteudo">
              <div
                ref={raiz}
                className="conclusoes-grafico"
                data-modo={modo}
                aria-label={`Comparação por ${unidade}`}
              >
                <div className="conclusoes-eixo" aria-hidden="true">
                  {[escala, escala * 0.75, escala * 0.5, escala * 0.25, 0].map((valor) => (
                    <span key={valor}>{valor}</span>
                  ))}
                </div>
                <div
                  className="conclusoes-plotagem"
                  style={{
                    minWidth:
                      modo === 'conclusoes' ? `${Math.max(320, grupos.length * 42)}px` : undefined,
                  }}
                >
                  <div className="conclusoes-grade" aria-hidden="true">
                    {[0, 1, 2, 3, 4].map((item, indice) => (
                      <span key={item} data-valor={(escala * (4 - indice)) / 4} />
                    ))}
                  </div>
                  <div
                    className="conclusoes-grade-vertical"
                    aria-hidden="true"
                    style={{ gridTemplateColumns: `repeat(${grupos.length || 1},minmax(0,1fr))` }}
                  >
                    {grupos.map((item) => (
                      <span key={item.dia} />
                    ))}
                  </div>
                  <svg
                    className="conclusoes-linha"
                    viewBox="0 0 1000 260"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d={caminhoTopo}
                      fill="none"
                      stroke="var(--conclusoes-azul)"
                      strokeWidth="2.2"
                      strokeDasharray="6 4"
                      opacity=".95"
                      vectorEffect="non-scaling-stroke"
                    />
                    {pontosTopo.map((ponto, indice) => (
                      <circle
                        key={indice}
                        cx={ponto.x}
                        cy={ponto.y}
                        r="3"
                        fill="var(--conclusoes-azul)"
                      />
                    ))}
                    {modo !== 'conclusoes' && (
                      <>
                        <path
                          d={caminhoTaxa}
                          fill="none"
                          stroke="var(--conclusoes-petroleo)"
                          strokeWidth="2.5"
                          strokeDasharray="7 6"
                          vectorEffect="non-scaling-stroke"
                        />
                        {grupos.map(
                          (grupo, indice) =>
                            grupo.taxaAnalise !== null && (
                              <circle
                                key={grupo.dia}
                                cx={((indice + 0.5) / grupos.length) * 1000}
                                cy={257 - (grupo.taxaAnalise / 100) * 250}
                                r="4"
                                fill="var(--conclusoes-petroleo)"
                                vectorEffect="non-scaling-stroke"
                              />
                            ),
                        )}
                      </>
                    )}
                  </svg>
                  <div
                    className="conclusoes-colunas"
                    role="group"
                    aria-label={
                      modo === 'conclusoes'
                        ? `Inspeções concluídas por ${unidade}`
                        : `${modo === 'geral' ? 'Análise geral' : 'Não conformidades'} por ${unidade}`
                    }
                    style={{ gridTemplateColumns: `repeat(${grupos.length || 1},minmax(0,1fr))` }}
                  >
                    {grupos.map((grupo) => (
                      <div className="conclusoes-coluna" key={grupo.dia}>
                        <button
                          type="button"
                          aria-pressed={selecionado === grupo.dia}
                          data-realce={ativo?.dia === grupo.dia}
                          aria-label={
                            modo === 'conclusoes'
                              ? `${grupo.intervalo}: ${grupo.valor} conclusões`
                              : modo === 'geral'
                                ? `${grupo.intervalo}: ${grupo.valor} concluídas, ${grupo.naoExecutadas ?? 'indisponível'} não executadas, ${grupo.comNc} com NC ou reprovadas, ${grupo.taxaAnalise === null ? 'taxa indisponível' : `${grupo.taxaAnalise}% de NC analisadas`}`
                                : `${grupo.intervalo}: ${grupo.ncIdentificadas} NC identificadas, ${grupo.ncAnalisadas} analisadas, ${grupo.taxaAnalise === null ? 'taxa indisponível' : `${grupo.taxaAnalise}% de análise`}`
                          }
                          onPointerEnter={(evento) => {
                            if (evento.pointerType !== 'touch') definirRealce(grupo.dia)
                          }}
                          onPointerLeave={() => definirRealce(null)}
                          onFocus={() => definirRealce(grupo.dia)}
                          onBlur={() => definirRealce(null)}
                          onClick={() =>
                            definirSelecionado((atual) => (atual === grupo.dia ? null : grupo.dia))
                          }
                        >
                          <span className="conclusoes-barras" aria-hidden="true">
                            {barras.map((item) => {
                              const valor = grupo[item.chave as keyof typeof grupo] as number | null
                              return (
                                <span
                                  key={item.chave}
                                  className="conclusoes-barra"
                                  data-serie={item.classe}
                                  data-zero={!valor}
                                  style={{ height: `${((valor ?? 0) / escala) * 100}%` }}
                                />
                              )
                            })}
                          </span>
                        </button>
                        <span className="conclusoes-rotulo" title={grupo.intervalo}>
                          {grupo.rotulo}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                {modo !== 'conclusoes' && (
                  <div className="conclusoes-eixo-percentual" aria-hidden="true">
                    <span>100%</span>
                    <span>50%</span>
                    <span>0%</span>
                  </div>
                )}
              </div>
              {ativo && (
                <div className="conclusoes-tooltip" role="status">
                  <div className="conclusoes-tooltip-topo">
                    <strong>{ativo.intervalo}</strong>
                    <span>
                      {modo === 'nc'
                        ? 'Não conformidades'
                        : modo === 'geral'
                          ? 'Análise geral'
                          : 'Conclusões'}
                    </span>
                  </div>
                  <div className="conclusoes-tooltip-destaque">
                    <strong>{ativo.valor}</strong>
                    <span>inspeções concluídas</span>
                  </div>
                  {modo !== 'conclusoes' && (
                    <div className="conclusoes-tooltip-metricas">
                      <div>
                        <b>{ativo.naoExecutadas ?? '—'}</b>
                        <span>Não executadas</span>
                      </div>
                      <div>
                        <b>{ativo.comNc}</b>
                        <span>Com NC ou reprovadas</span>
                        <small>{percentual(ativo.comNc, ativo.valor)} das concluídas</small>
                      </div>
                      <div>
                        <b>{ativo.ncIdentificadas}</b>
                        <span>NC identificadas</span>
                      </div>
                      <div>
                        <b>{ativo.taxaAnalise === null ? '—' : `${ativo.taxaAnalise}%`}</b>
                        <span>Taxa de análise</span>
                        <small>{ativo.ncAnalisadas} analisadas</small>
                      </div>
                    </div>
                  )}
                  {!!ativo.executores?.length && (
                    <div className="conclusoes-tooltip-executores">
                      <small>Mais execuções</small>
                      <ol>
                        {ativo.executores.slice(0, 3).map((item) => (
                          <li key={item.nome}>
                            <span>{item.nome}</span>
                            <b>{item.quantidade}</b>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              )}
              {!ativo && (
                <div className="conclusoes-detalhe" aria-live="polite">
                  <strong>
                    {existePico
                      ? `${modo === 'nc' ? 'Pico de NC' : 'Pico de conclusões'}: ${pico!.intervalo}`
                      : modo === 'nc'
                        ? 'Sem NC identificadas'
                        : 'Sem conclusões no período'}
                  </strong>
                  <span>Toque em uma coluna para ver os valores.</span>
                </div>
              )}
              {modo === 'conclusoes' && analise.totais.concluidas === 0 && (
                <p className="conclusoes-vazio">
                  Nenhuma inspeção concluída neste período. Escolha outras datas para consultar.
                </p>
              )}
              {analise.agendaIndisponivel && modo === 'geral' && (
                <p className="conclusoes-aviso" role="status">
                  Agenda indisponível neste dispositivo. O indicador de não executadas não foi
                  calculado.
                </p>
              )}
              {modo === 'nc' && profunda && mostrarCorrecao && (
                <GraficoCorrecao
                  {...correcoesNc(
                    registros,
                    ocorrencias,
                    frente,
                    filtroCorrecao.inicio,
                    filtroCorrecao.fim,
                    filtroCorrecao.categoria,
                  )}
                />
              )}
              {modo === 'nc' && (
                <div className="conclusoes-profunda-acao">
                  <button
                    type="button"
                    className="conclusoes-profunda-gatilho"
                    aria-expanded={profunda}
                    aria-controls="conclusoes-analise-profunda"
                    onClick={() => definirProfunda((valor) => !valor)}
                  >
                    {profunda ? 'Fechar análise profunda' : 'Análise profunda'}
                  </button>
                </div>
              )}
            </div>
            <div id="conclusoes-analise-profunda" className="conclusoes-profunda-slot">
              <AnaliseProfunda
                aberta={modo === 'nc' && profunda}
                registros={registros}
                ocorrencias={ocorrencias}
                frente={frente}
                categoria={filtroCorrecao.categoria}
                aoFiltrar={definirFiltroCorrecao}
                mostrarCorrecao={mostrarCorrecao}
                aoMostrarCorrecao={() => definirMostrarCorrecao((valor) => !valor)}
              />
            </div>
          </div>
        </div>
      </CardResize>
      {MOSTRAR_CONSULTA_DIARIA && (
        <div className="home-dados-grafico conclusoes-dados">
          <Recolhivel titulo="Consultar valores por dia" nome="Consultar valores por dia">
            <dl>
              {analise.pontos.map((item) => (
                <div key={item.dia}>
                  <dt>{item.rotulo}</dt>
                  <dd>
                    {modo === 'conclusoes'
                      ? item.valor
                      : modo === 'geral'
                        ? `${item.valor} concluídas · ${item.naoExecutadas ?? '—'} não executadas · ${item.comNc} com NC`
                        : `${item.ncIdentificadas} NC · ${item.ncAnalisadas} analisadas`}
                  </dd>
                </div>
              ))}
            </dl>
          </Recolhivel>
        </div>
      )}
    </section>
  )
}
