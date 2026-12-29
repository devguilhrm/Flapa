import { Delete02Icon, Edit02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { animate, stagger } from 'animejs'
import { useEffect, useRef, useState } from 'react'
import {
  agendaCentral,
  consultarAgenda,
  obterAlteracaoExemplo,
  removerAgendamento,
  restaurarAgendamento,
  restaurarEdicaoAgendamento,
  salvarAlteracaoExemplo,
} from '../../../../../app/composicao/agenda'
import { SuccessCheck } from '../../../../../components/feedback/SuccessCheck'
import { useAnimacaoGrafico } from '../../../../../components/hooks/useAnimacaoGrafico'
import { Icone, IconeEquipamento } from '../../../../../components/Icone'
import { CardResize } from '../../../../../components/layout/CardResize'
import { Recolhivel } from '../../../../../components/layout/Recolhivel'
import { AbasDeslizantes } from '../../../../../components/navigation/AbasDeslizantes'
import { NumeroAnimado } from '../../../../indicadores/api/presentation/NumeroAnimado'
import {
  diaAgenda,
  type Agendamento,
  type EquipamentoAgenda,
  type ModeloAgenda,
  type PeriodoAgenda,
} from '../../domain/dados'
import { resumirAgenda } from '../../domain/regras'
import { useConsultaAgendaCentral } from '../hooks/useConsultaAgendaCentral'
import '../styles/CardAgenda.css'
import { CancelamentoProgramacao } from './CancelamentoProgramacao'
import { DecisaoCancelamento } from './DecisaoCancelamento'
import { DocumentoProgramacao } from './DocumentoProgramacao'
import { FormularioAgendamento } from './FormularioAgendamento'
import { FormularioEdicaoExemplo } from './FormularioEdicaoExemplo'
import SwipeRow from '../../../../../components/interaction/SwipeRow'

const filtrosGrafico = [
  { valor: 'todas', rotulo: 'Todas' },
  { valor: 'agendadas', rotulo: 'Agendadas' },
  { valor: 'finalizadas', rotulo: 'Finalizadas' },
  { valor: 'atrasadas', rotulo: 'Atrasadas' },
]
const coresGrafico = {
  todas: ['#1769aa', '#087f8c', '#16834f', '#a65716', '#b53349', '#315d91'],
  agendadas: ['#1769aa', '#075e9b', '#087f8c', '#245aa0', '#126c76', '#304e95'],
  finalizadas: ['#16834f', '#087451', '#126c76', '#257a3d', '#006d65', '#1e6b46'],
  atrasadas: ['#b53349', '#a5263d', '#a65716', '#a92e52', '#8f3d16', '#9e2633'],
}
type FiltroGrafico = keyof typeof coresGrafico
const opcoes = [
  { valor: 'hoje', rotulo: 'Hoje' },
  { valor: 'semana', rotulo: 'Semana' },
  { valor: 'mes', rotulo: 'Mês' },
  { valor: 'data', rotulo: 'Data' },
]
const itensPorPagina = 6
const situacoes = { PENDENTE: 'Prevista', ATENDIDA: 'Realizada', CANCELADA: 'Cancelada' }
const horario = (data: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Recife',
  }).format(new Date(data))
const dataCurta = (dia: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    timeZone: 'America/Recife',
  }).format(new Date(`${dia}T12:00:00-03:00`))

export function CardAgenda({
  frente = '',
  equipamentos = [],
  modelos = [],
  aoAplicarFrente,
  aoSalvarAgendamento,
}: {
  frente?: string
  equipamentos?: EquipamentoAgenda[]
  modelos?: ModeloAgenda[]
  aoAplicarFrente?: (frente: string) => void
  aoSalvarAgendamento?: () => void
}) {
  const [agora, definirAgora] = useState(() => new Date())
  const [periodo, definirPeriodo] = useState<PeriodoAgenda>('hoje')
  const [data, definirData] = useState(() => diaAgenda(new Date()))
  const [pagina, definirPagina] = useState(0)
  const [filtroGrafico, definirFiltroGrafico] = useState<FiltroGrafico>('todas')
  const [faixaSelecionada, definirFaixaSelecionada] = useState<number>()
  const [formularioAberto, definirFormulario] = useState(false)
  const [salvo, definirSalvo] = useState<{ item: Agendamento; criado: boolean }>()
  const [edicao, definirEdicao] = useState<Agendamento>()
  const [edicaoOriginal, definirEdicaoOriginal] = useState<Agendamento | null | undefined>()
  const [aviso, definirAviso] = useState<{ titulo: string; desfazer: () => void }>()
  const [removendo, definirRemovendo] = useState<string>()
  const [cancelamento, definirCancelamento] = useState<Agendamento>()
  const [erroComando, definirErroComando] = useState('')
  const [decisao, definirDecisao] = useState<{ id: string; mensagem: string }>()
  const central = useConsultaAgendaCentral({ periodo, data, frente }, agora)
  const acao = useRef<HTMLButtonElement>(null)
  const raiz = useRef<HTMLDivElement>(null)
  const gestoAviso = useRef<number | undefined>(undefined)
  useEffect(() => {
    const atualizar = () => definirAgora(new Date())
    window.addEventListener('focus', atualizar)
    window.addEventListener('storage', atualizar)
    const timer = window.setInterval(atualizar, 60000)
    return () => {
      window.removeEventListener('focus', atualizar)
      window.removeEventListener('storage', atualizar)
      window.clearInterval(timer)
    }
  }, [])
  useEffect(() => {
    if (!aviso) return
    const timer = window.setTimeout(() => definirAviso(undefined), 5000)
    return () => window.clearTimeout(timer)
  }, [aviso])

  let erro = central.erro
  let resumo: ReturnType<typeof consultarAgenda> | undefined
  try {
    resumo = central.ativo
      ? resumirAgenda(central.registros, { periodo, data, frente }, agora)
      : consultarAgenda({ periodo, data, frente }, agora)
  } catch (falha) {
    erro = falha instanceof Error ? falha.message : 'Não foi possível consultar a agenda.'
  }
  const registrosGrafico =
    resumo?.registros.filter(
      (item) =>
        filtroGrafico === 'todas' ||
        (filtroGrafico === 'agendadas' && item.situacao === 'PENDENTE') ||
        (filtroGrafico === 'finalizadas' && item.situacao === 'ATENDIDA') ||
        (filtroGrafico === 'atrasadas' &&
          item.situacao === 'PENDENTE' &&
          new Date(item.programadaPara) < agora),
    ) ?? []
  const serieGrafico = resumo
    ? resumirAgenda(registrosGrafico, { periodo, data, frente }, agora).serie
    : []
  const faixa = faixaSelecionada === undefined ? undefined : serieGrafico[faixaSelecionada]
  const registrosLista = faixa
    ? registrosGrafico.filter((item) => faixa.ids.includes(item.id))
    : (resumo?.registros ?? [])
  const paginas = Math.max(1, Math.ceil(registrosLista.length / itensPorPagina))
  const atual = Math.min(pagina, paginas - 1)
  const visiveis = registrosLista.slice(atual * itensPorPagina, (atual + 1) * itensPorPagina)
  const assinatura = `${periodo}:${data}:${frente}:${atual}:${resumo?.inicio}:${resumo?.total}:${filtroGrafico}:${salvo?.item.id ?? ''}`
  useAnimacaoGrafico(raiz, assinatura, (finalizar) => {
    const confirmacao = raiz.current?.querySelector('.agenda-confirmacao')
    if (confirmacao)
      animate(confirmacao, {
        opacity: [0.45, 1],
        translateY: [5, 0],
        duration: 240,
        ease: 'out(3)',
      })
    if (!raiz.current?.querySelector('.agenda-coluna i')) {
      finalizar()
      return
    }
    animate('.agenda-item', {
      opacity: [0.4, 1],
      translateY: [8, 0],
      scale: [0.99, 1],
      duration: 350,
      delay: stagger(45),
      ease: 'out(3)',
    })
    animate('.agenda-coluna i', {
      scaleY: [0, 1],
      duration: 450,
      delay: stagger(30),
      ease: 'out(3)',
      onComplete: finalizar,
    })
  })
  const maior = Math.max(1, ...serieGrafico.map((s) => s.quantidade))
  const hoje = diaAgenda(agora)
  const titulo = {
    hoje: 'Inspeções de hoje',
    semana: 'Inspeções da semana',
    mes: 'Inspeções do mês',
    data: 'Inspeções da data',
  }[periodo]
  const dataCalendario = resumo?.inicio ?? hoje

  function fecharFormulario() {
    definirFormulario(false)
    acao.current?.focus()
  }

  function mostrarSalvo(item: Agendamento) {
    if (central.ativo) {
      central.confirmar(item)
      const anterior = edicao
      if (anterior?.central) {
        definirAviso({
          titulo: 'Reprogramação confirmada no servidor.',
          desfazer: () => {
            void agendaCentral
              .desfazerReprogramacao(item, anterior)
              .then(central.confirmar)
              .catch((falha: unknown) =>
                definirErroComando(
                  falha instanceof Error
                    ? falha.message
                    : 'Não foi possível reverter a reprogramação.',
                ),
              )
          },
        })
      }
      const dia = diaAgenda(new Date(item.programadaPara))
      definirData(dia)
      definirPeriodo(dia === hoje ? 'hoje' : 'data')
      definirPagina(0)
      definirEdicao(undefined)
      definirSalvo({ item, criado: !anterior })
      fecharFormulario()
      central.atualizar()
      aoSalvarAgendamento?.()
      return
    }
    if (edicao) {
      const anterior = edicao
      definirAviso({
        titulo: 'Inspeção alterada',
        desfazer: () => {
          restaurarEdicaoAgendamento(anterior)
          definirAgora(new Date())
        },
      })
      definirEdicao(undefined)
    }
    const dia = diaAgenda(new Date(item.programadaPara))
    definirData(dia)
    definirPeriodo(dia === hoje ? 'hoje' : 'data')
    if (frente && frente !== item.frente) aoAplicarFrente?.(item.frente)
    const lista = consultarAgenda({
      periodo: 'data',
      data: dia,
      frente: frente ? item.frente : '',
    }).registros
    definirPagina(
      Math.max(
        0,
        Math.floor(lista.findIndex((registro) => registro.id === item.id) / itensPorPagina),
      ),
    )
    definirSalvo({ item, criado: !edicao })
    fecharFormulario()
    aoSalvarAgendamento?.()
  }

  function iniciarEdicao(item: Agendamento) {
    definirEdicaoOriginal(item.exemplo ? obterAlteracaoExemplo(item.id) : undefined)
    definirEdicao(item)
  }

  function salvarExemplo(item: Agendamento) {
    if (!edicao) return
    const anterior = edicaoOriginal
    try {
      salvarAlteracaoExemplo(item.id, item)
      definirAviso({
        titulo: 'Exemplo alterado neste dispositivo',
        desfazer: () => {
          salvarAlteracaoExemplo(item.id, anterior)
          definirAgora(new Date())
        },
      })
      definirEdicao(undefined)
      definirAgora(new Date())
      aoSalvarAgendamento?.()
    } catch {
      definirAviso({ titulo: 'Não foi possível salvar a alteração.', desfazer: () => {} })
    }
  }

  function excluir(item: Agendamento, animar = true) {
    if (central.ativo) {
      definirCancelamento(item)
      return
    }
    if (removendo) return
    const anterior = item.exemplo ? obterAlteracaoExemplo(item.id) : undefined
    definirRemovendo(item.id)
    window.setTimeout(
      () => {
        try {
          if (item.exemplo) salvarAlteracaoExemplo(item.id, null)
          else removerAgendamento(item.id)
          definirAviso({
            titulo: 'Inspeção removida',
            desfazer: () => {
              if (item.exemplo) salvarAlteracaoExemplo(item.id, anterior)
              else restaurarAgendamento(item)
              definirAgora(new Date())
            },
          })
          definirAgora(new Date())
          aoSalvarAgendamento?.()
        } catch {
          definirAviso({ titulo: 'Não foi possível remover a inspeção.', desfazer: () => {} })
        }
        definirRemovendo(undefined)
      },
      animar && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 200 : 0,
    )
  }

  function confirmarCancelamento(item: Agendamento) {
    central.confirmar(item)
    definirCancelamento(undefined)
    definirErroComando('')
    definirAviso({
      titulo: 'Cancelamento confirmado no servidor.',
      desfazer: () => {
        void agendaCentral
          .restaurar(item, 'Reversão do cancelamento pelo gestor.')
          .then((restaurado) => {
            central.confirmar(restaurado)
            definirErroComando('')
          })
          .catch((falha: unknown) => {
            definirErroComando(
              falha instanceof Error ? falha.message : 'Não foi possível reverter o cancelamento.',
            )
          })
      },
    })
  }

  return (
    <section id="agenda-inspecoes" className="agenda-widget" aria-label="Agenda de inspeções">
      <div className="agenda-vidro" ref={raiz}>
        <header className="agenda-cabecalho">
          <div>
            <p className="agenda-sobretitulo">AGENDA DE INSPEÇÕES</p>
            <h2>{titulo}</h2>
          </div>
          <div className="agenda-acoes-cabecalho">
            <button
              ref={acao}
              type="button"
              className="button primary agenda-botao-agendar"
              aria-expanded={formularioAberto}
              aria-controls="agenda-agendamento"
              onClick={() => {
                definirFormulario((atual) => !atual)
                definirSalvo(undefined)
              }}
            >
              <Icone nome="mais" tamanho={18} />
              Agendar inspeção
            </button>
            <div className="agenda-calendario" aria-hidden="true">
              <span>
                {new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'America/Recife' })
                  .format(new Date(`${dataCalendario}T12:00:00-03:00`))
                  .replace('.', '')}
              </span>
              <strong>{dataCalendario.slice(-2)}</strong>
            </div>
          </div>
        </header>

        <div
          onKeyDown={(evento) => {
            if (evento.key === 'Escape' && formularioAberto) fecharFormulario()
          }}
        >
          <CardResize id="agenda-agendamento">
            {formularioAberto && (
              <FormularioAgendamento
                equipamentos={equipamentos}
                modelos={modelos}
                dia={dataCalendario}
                aoSalvar={mostrarSalvo}
                aoCancelar={fecharFormulario}
              />
            )}
          </CardResize>
        </div>
        {salvo && (
          <p className="agenda-confirmacao" role="status">
            {salvo.criado && <SuccessCheck key={salvo.item.id} />}
            <span>
              Agendamento de {salvo.item.frota} salvo{' '}
              {central.ativo ? 'no servidor' : 'neste dispositivo'} para{' '}
              {dataCurta(diaAgenda(new Date(salvo.item.programadaPara)))} às{' '}
              {horario(salvo.item.programadaPara)}.
            </span>
          </p>
        )}

        <AbasDeslizantes
          filtro
          rotulo="Período da agenda"
          opcoes={opcoes}
          valor={periodo}
          aoAlterar={(valor) => {
            definirPeriodo(valor as PeriodoAgenda)
            definirPagina(0)
            definirFaixaSelecionada(undefined)
          }}
          className="agenda-periodos"
        />
        {periodo === 'data' && (
          <label className="agenda-data">
            Data da agenda
            <input
              type="date"
              value={data}
              onChange={(e) => {
                definirData(e.target.value)
                definirPagina(0)
                definirFaixaSelecionada(undefined)
              }}
            />
          </label>
        )}

        {cancelamento && (
          <CancelamentoProgramacao
            key={cancelamento.id}
            item={cancelamento}
            aoConfirmar={confirmarCancelamento}
            aoFechar={() => definirCancelamento(undefined)}
          />
        )}
        {erroComando && <p role="alert">{erroComando}</p>}
        {decisao && !central.registros.some((item) => item.id === decisao.id) && (
          <p role="status">{decisao.mensagem}</p>
        )}
        {central.carregando && <p role="status">Consultando agenda central…</p>}
        {erro ? (
          <p className="agenda-vazio" role="alert">
            {erro}
            {central.ativo && (
              <button type="button" onClick={central.atualizar}>
                Tentar novamente
              </button>
            )}
          </p>
        ) : (
          resumo && (
            <div className="agenda-conteudo">
              <div className="agenda-painel-resumo">
                <div className="agenda-numeros" aria-live="polite">
                  <p>
                    <strong>
                      <NumeroAnimado valor={resumo.total} />
                    </strong>
                    <span>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 7v5l3 2" />
                      </svg>
                      {resumo.total === 1 ? 'inspeção agendada' : 'inspeções agendadas'}
                    </span>
                  </p>
                </div>
                <dl className="agenda-estados">
                  <div>
                    <dt>
                      <i className="agenda-dot prevista" />
                      Previstas
                    </dt>
                    <dd>{resumo.previstas}</dd>
                  </div>
                  <div>
                    <dt>
                      <i className="agenda-dot realizada" />
                      Realizadas
                    </dt>
                    <dd>{resumo.realizadas}</dd>
                  </div>
                  <div>
                    <dt>
                      <i className="agenda-dot cancelada" />
                      Canceladas
                    </dt>
                    <dd>{resumo.canceladas}</dd>
                  </div>
                </dl>

                <div className="agenda-mini-titulo">
                  <span>
                    {resumo.inicio === resumo.fim
                      ? 'Distribuição por horário'
                      : periodo === 'mes'
                        ? 'Distribuição por semana'
                        : 'Distribuição por dia'}
                  </span>
                  <small>{registrosGrafico.length} no período</small>
                </div>
                <AbasDeslizantes
                  filtro
                  rotulo="Filtrar distribuição de inspeções"
                  opcoes={filtrosGrafico}
                  valor={filtroGrafico}
                  aoAlterar={(valor) => {
                    definirFiltroGrafico(valor as FiltroGrafico)
                    definirFaixaSelecionada(undefined)
                    definirPagina(0)
                  }}
                  className="agenda-filtros-grafico"
                />
                <div
                  className="agenda-mini-grafico"
                  role="group"
                  aria-label={`Distribuição ${filtrosGrafico.find((opcao) => opcao.valor === filtroGrafico)?.rotulo}`}
                >
                  {serieGrafico.map((s, indice) => (
                    <button
                      type="button"
                      className="agenda-coluna"
                      key={s.rotulo}
                      aria-pressed={faixaSelecionada === indice}
                      disabled={!s.quantidade}
                      onClick={() => {
                        definirFaixaSelecionada(faixaSelecionada === indice ? undefined : indice)
                        definirPagina(0)
                      }}
                      aria-label={`Ver ${s.quantidade} ${s.quantidade === 1 ? 'inspeção' : 'inspeções'} em ${s.descricao}`}
                    >
                      <strong>{s.quantidade}</strong>
                      <span>
                        <i
                          style={{
                            height: `${Math.max(3, (s.quantidade / maior) * 100)}%`,
                            backgroundColor: s.quantidade
                              ? coresGrafico[filtroGrafico][
                                  indice % coresGrafico[filtroGrafico].length
                                ]
                              : undefined,
                          }}
                          data-vazio={!s.quantidade}
                        />
                      </span>
                      <small>{s.rotulo}</small>
                      <em className="agenda-coluna-tooltip">
                        {s.quantidade
                          ? `Clique para ver ${s.quantidade} ${s.quantidade === 1 ? 'inspeção' : 'inspeções'}`
                          : 'Sem inspeções'}
                        <br />
                        {s.descricao}
                      </em>
                    </button>
                  ))}
                </div>
              </div>

              <div className="agenda-programacao t-page-slide" data-page={edicao ? '2' : '1'}>
                <div className="t-page" data-page-id="1" inert={!!edicao}>
                  <div className="agenda-lista-cabecalho">
                    <h3>{faixa ? `Inspeções em ${faixa.descricao}` : 'Inspeções'}</h3>
                    {faixa ? (
                      <button
                        type="button"
                        onClick={() => {
                          definirFaixaSelecionada(undefined)
                          definirPagina(0)
                        }}
                      >
                        Limpar filtro
                      </button>
                    ) : (
                      <small>Horário de Recife</small>
                    )}
                  </div>
                  <ul className="agenda-lista">
                    {visiveis.map((item) => (
                      <li
                        key={item.id}
                        className="agenda-item"
                        data-situacao={item.situacao}
                        data-removendo={removendo === item.id}
                      >
                        <SwipeRow
                          // Apenas o arraste está desativado. Remova swipeEnabled={false} para reativá-lo; clique e teclado seguem disponíveis.
                          swipeEnabled={false}
                          actions={[
                            {
                              id: 'delete',
                              label: central.ativo ? 'Cancelar' : 'Excluir',
                              dismiss: central.ativo ? false : undefined,
                              icon: <HugeiconsIcon icon={Delete02Icon} size={20} />,
                              onSelect: () => excluir(item),
                            },
                            {
                              id: 'edit',
                              label: 'Editar',
                              icon: <HugeiconsIcon icon={Edit02Icon} size={20} />,
                              onSelect: () => iniciarEdicao(item),
                            },
                          ]}
                          actionColor="#b83f53"
                          drawerColor="#2d6193"
                          rowColor="#ffffff"
                          textColor="#17304c"
                          height={88}
                          radius={11}
                          actionWidth={80}
                          direction="left"
                          snapBounce={0.2}
                          resistance={0.55}
                          collapseMs={200}
                          commitAt={0.6}
                          fullSwipe={false}
                          dragHandleSelector=".t-acc-head"
                          label={`Ações da inspeção ${item.frota}`}
                        >
                          <Recolhivel
                            nome={`Detalhar agendamento de ${item.frota} às ${horario(item.programadaPara)}, ${situacoes[item.situacao]}`}
                            titulo={
                              <span className="agenda-item-resumo">
                                <time dateTime={item.programadaPara}>
                                  <svg
                                    className="agenda-relogio"
                                    width="16"
                                    height="16"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                  >
                                    <circle cx="12" cy="12" r="9" />
                                    <path d="M12 6.5V12l3.5 2" />
                                  </svg>
                                  <strong>{horario(item.programadaPara)}</strong>
                                  {periodo !== 'hoje' && (
                                    <small>
                                      {dataCurta(diaAgenda(new Date(item.programadaPara)))}
                                    </small>
                                  )}
                                </time>
                                <span className="agenda-icone-frota">
                                  <IconeEquipamento categoria={item.categoria} />
                                </span>
                                <span className="agenda-identidade">
                                  <strong>{item.frota}</strong>
                                  <span>{item.inspetor}</span>
                                </span>
                                <span className={`agenda-situacao ${item.situacao.toLowerCase()}`}>
                                  {situacoes[item.situacao]}
                                </span>
                              </span>
                            }
                          >
                            <div className="agenda-detalhe">
                              <div>
                                <strong>{item.equipamento}</strong>
                                <p>{item.checklist}</p>
                                {item.central && (
                                  <p>
                                    Origem:{' '}
                                    {item.central.naoConformidadeId ? 'Ocorrência' : 'Rotina'}
                                  </p>
                                )}
                                <small>{item.frente}</small>
                              </div>
                            </div>
                            {central.ativo && item.central?.pedidoCancelamento && (
                              <DecisaoCancelamento
                                key={item.central.pedidoCancelamento.id}
                                item={item}
                                aoConfirmar={(registro) => {
                                  central.confirmar(registro)
                                  const pedido = registro.central?.pedidoCancelamento
                                  if (pedido && pedido.state !== 'PENDING') {
                                    definirDecisao({
                                      id: registro.id,
                                      mensagem:
                                        `${pedido.state === 'APPROVED' ? 'Pedido aprovado.' : 'Pedido recusado.'} ${pedido.decisionReason ?? ''}`.trim(),
                                    })
                                  }
                                }}
                              />
                            )}
                            {central.ativo && (
                              <DocumentoProgramacao key={item.central?.documentoId} item={item} />
                            )}
                          </Recolhivel>
                          <span className="agenda-item-acoes">
                            <button
                              type="button"
                              aria-label={`Editar inspeção de ${item.frota}`}
                              onClick={() => iniciarEdicao(item)}
                            >
                              <svg
                                viewBox="0 0 24 24"
                                width="17"
                                height="17"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="m4 16-.5 4.5L8 20l11-11-4-4L4 16Z" />
                                <path d="m13.5 6.5 4 4" />
                              </svg>
                            </button>
                            <button
                              type="button"
                              aria-label={`${central.ativo ? 'Cancelar' : 'Remover'} inspeção de ${item.frota}`}
                              disabled={central.ativo && item.situacao !== 'PENDENTE'}
                              onClick={() => excluir(item)}
                            >
                              <svg
                                viewBox="0 0 24 24"
                                width="17"
                                height="17"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="M4 7h16M9 7V4h6v3m-9 0 1 14h10l1-14M10 11v6m4-6v6" />
                              </svg>
                            </button>
                          </span>
                        </SwipeRow>
                      </li>
                    ))}
                  </ul>
                  {!visiveis.length && (
                    <p className="agenda-vazio">Nenhuma inspeção agendada para esta seleção.</p>
                  )}
                  {paginas > 1 && (
                    <nav className="agenda-paginacao" aria-label="Paginação da agenda">
                      <button
                        type="button"
                        disabled={!atual}
                        onClick={() => definirPagina(atual - 1)}
                      >
                        Anterior
                      </button>
                      <span>
                        {atual + 1} de {paginas}
                      </span>
                      <button
                        type="button"
                        disabled={atual === paginas - 1}
                        onClick={() => definirPagina(atual + 1)}
                      >
                        Próxima
                      </button>
                    </nav>
                  )}
                </div>
                <div className="t-page" data-page-id="2" inert={!edicao}>
                  {edicao &&
                    (edicao.exemplo ? (
                      <FormularioEdicaoExemplo
                        key={edicao.id}
                        item={edicao}
                        aoSalvar={salvarExemplo}
                        aoCancelar={() => definirEdicao(undefined)}
                      />
                    ) : (
                      <FormularioAgendamento
                        key={edicao.id}
                        equipamentos={equipamentos}
                        modelos={modelos}
                        dia={diaAgenda(new Date(edicao.programadaPara))}
                        edicao={edicao}
                        aoSalvar={mostrarSalvo}
                        aoCancelar={() => definirEdicao(undefined)}
                      />
                    ))}
                </div>
              </div>
            </div>
          )
        )}
        {aviso && (
          <div
            className="agenda-toast"
            role="status"
            onPointerDown={(evento) => {
              gestoAviso.current = evento.clientY
            }}
            onPointerUp={(evento) => {
              if (
                gestoAviso.current !== undefined &&
                Math.abs(evento.clientY - gestoAviso.current) > 40
              )
                definirAviso(undefined)
              gestoAviso.current = undefined
            }}
          >
            <span>{aviso.titulo}</span>
            <button
              type="button"
              onClick={() => {
                aviso.desfazer()
                definirAviso(undefined)
                aoSalvarAgendamento?.()
              }}
            >
              Desfazer
            </button>
            <button type="button" aria-label="Fechar aviso" onClick={() => definirAviso(undefined)}>
              ×
            </button>
          </div>
        )}
        <footer className="agenda-rodape">
          <span>
            {central.ativo
              ? 'Programações da frente operacional'
              : 'Agendamentos locais e exemplos'}
          </span>
        </footer>
      </div>
    </section>
  )
}
