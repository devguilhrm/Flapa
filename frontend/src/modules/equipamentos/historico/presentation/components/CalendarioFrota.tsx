import { useState } from 'react'
import { Icone } from '../../../../../components/Icone'
import { AbasDeslizantes } from '../../../../../components/navigation/AbasDeslizantes'
import type { FiltrosEquipamentos } from '../../../cadastro/domain/filtros'
import {
  dataCalendario,
  diaBrasil,
  diasDoMes,
  moverCalendario,
  periodoVisivel,
  somarDias,
} from '../../domain/calendario'
import type { EventoFrota, PeriodoCalendario, VisualizacaoCalendario } from '../../domain/dados'
import { useHistoricoFrota } from '../hooks/useHistoricoFrota'
import '../styles/CalendarioFrota.css'

const modos = [
  { valor: 'mes', rotulo: 'Mês' },
  { valor: 'semana', rotulo: 'Semana' },
  { valor: 'ano', rotulo: 'Ano' },
]
const semana = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
const mesAno = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const dataLonga = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'UTC' })
const hora = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'America/Sao_Paulo',
})
const dataCurta = (dia: string) => dia.split('-').reverse().join('/')
const legenda = [
  { tipo: 'adicionado', rotulo: 'Adicionados' },
  { tipo: 'alterado', rotulo: 'Modificados' },
  { tipo: 'excluido', rotulo: 'Excluídos' },
  { tipo: 'inspecao', rotulo: 'Inspeções' },
  { tipo: 'agendamento', rotulo: 'Agendamentos' },
  { tipo: 'registro-inicial', rotulo: 'Primeiro registro' },
]

type Props = {
  filtros: FiltrosEquipamentos
  busca: string
  aoMudarPeriodo: (periodo: PeriodoCalendario | undefined) => void
}

export function CalendarioFrota({ filtros, busca, aoMudarPeriodo }: Props) {
  const hoje = diaBrasil(new Date())
  const [visualizacao, definirVisualizacao] = useState<VisualizacaoCalendario>('mes')
  const [referencia, definirReferencia] = useState(filtros.inicio || filtros.fim || hoje)
  const [diaSelecionado, definirDiaSelecionado] = useState<string>()
  const visivel = periodoVisivel(referencia, visualizacao)
  const periodo = {
    inicio:
      filtros.inicio || (filtros.fim ? periodoVisivel(filtros.fim, 'mes').inicio : visivel.inicio),
    fim: filtros.fim || (filtros.inicio ? periodoVisivel(filtros.inicio, 'mes').fim : visivel.fim),
  }
  const { dados, erro } = useHistoricoFrota(filtros, busca, periodo)
  const eventosPorDia = dados?.porDia ?? {}
  const eventosDoDia = diaSelecionado ? (eventosPorDia[diaSelecionado] ?? []) : []

  function navegar(direcao: number) {
    definirReferencia(moverCalendario(referencia, visualizacao, direcao))
    definirDiaSelecionado(undefined)
  }

  function mudarModo(valor: string) {
    if (valor === 'mes' || valor === 'semana' || valor === 'ano') {
      definirVisualizacao(valor)
      definirDiaSelecionado(undefined)
    }
  }

  function selecionarDia(dia: string) {
    definirDiaSelecionado(dia)
    if (visualizacao === 'ano') {
      definirReferencia(dia)
      definirVisualizacao('mes')
    }
  }

  function renderDia(dia: string, mes: string, compacto = false) {
    const itens = eventosPorDia[dia] ?? []
    const fora = dia < periodo.inicio || dia > periodo.fim
    if (compacto)
      return (
        <span
          className="frota-cal-dia"
          key={dia}
          data-outro-mes={dia.slice(0, 7) !== mes}
          data-hoje={dia === hoje}
          data-fora-periodo={fora}
          aria-label={`${dataLonga.format(dataCalendario(dia))}, ${itens.length} eventos`}
        >
          <span className="frota-cal-numero">{Number(dia.slice(-2))}</span>
          {itens.length > 0 && <span className="frota-cal-ponto" aria-hidden="true" />}
        </span>
      )
    return (
      <button
        type="button"
        className="frota-cal-dia"
        key={dia}
        onClick={() => selecionarDia(dia)}
        data-outro-mes={dia.slice(0, 7) !== mes}
        data-hoje={dia === hoje}
        data-fora-periodo={fora}
        aria-pressed={diaSelecionado === dia}
        aria-label={`${dataLonga.format(dataCalendario(dia))}, ${itens.length} eventos`}
      >
        <span className="frota-cal-numero">{Number(dia.slice(-2))}</span>
        <>
          <span className="frota-cal-eventos" aria-hidden="true">
            {itens.slice(0, 2).map((item) => (
              <span key={item.id} data-tipo={item.tipo}>
                {item.equipamento.frota}
                <small>{item.titulo}</small>
              </span>
            ))}
          </span>
          {itens.length > 2 && (
            <small className="frota-cal-mais">+{itens.length - 2} eventos</small>
          )}
          {itens.length > 0 && <span className="frota-cal-contagem-mobile">{itens.length}</span>}
        </>
      </button>
    )
  }

  const mesesDoAno = Array.from(
    { length: 12 },
    (_, indice) => `${referencia.slice(0, 4)}-${String(indice + 1).padStart(2, '0')}-01`,
  )
  const diasVisiveis =
    visualizacao === 'semana'
      ? Array.from({ length: 7 }, (_, indice) => somarDias(visivel.inicio, indice))
      : diasDoMes(referencia)
  const titulo =
    visualizacao === 'ano'
      ? referencia.slice(0, 4)
      : visualizacao === 'semana'
        ? `${dataCurta(visivel.inicio)} — ${dataCurta(visivel.fim)}`
        : mesAno.format(dataCalendario(referencia))

  return (
    <section className="frota-calendario" aria-label="Calendário de eventos da frota">
      <header className="frota-cal-cabecalho">
        <div>
          <h2>Calendário da frota</h2>
          <p>Cadastros e inspeções ao longo do tempo.</p>
        </div>
        <AbasDeslizantes
          filtro
          rotulo="Visualização do calendário"
          opcoes={modos}
          valor={visualizacao}
          aoAlterar={mudarModo}
        />
      </header>
      <div className="frota-cal-periodo">
        <span>
          <Icone nome="calendario" tamanho={17} /> Resumo de {dataCurta(periodo.inicio)} até{' '}
          {dataCurta(periodo.fim)}
        </span>
        {(filtros.inicio || filtros.fim) && (
          <button className="equip-link" type="button" onClick={() => aoMudarPeriodo(undefined)}>
            Usar período da visualização
          </button>
        )}
      </div>
      {erro && (
        <p className="equip-erro-formulario" role="alert">
          {erro}
        </p>
      )}
      {dados?.avisos.map((aviso) => (
        <p key={aviso} className="frota-cal-aviso" role="alert">
          {aviso}
        </p>
      ))}
      {!dados && !erro && <p role="status">Carregando eventos…</p>}
      {dados && (
        <>
          <div className="frota-cal-resumo" aria-label="Resumo do período">
            {[
              ['Adicionados', dados.resumo.adicionados],
              ['Modificações', dados.resumo.alteracoes],
              ['Excluídos', dados.resumo.excluidos],
              ['Inspeções', dados.resumo.inspecoes],
              ['Agendamentos', dados.resumo.agendamentos],
              ['Manutenções', dados.resumo.manutencoes],
              ['Dias na oficina', dados.resumo.diasOficina],
            ].map(([rotulo, valor]) => (
              <div key={rotulo}>
                <span>{rotulo}</span>
                <strong data-indisponivel={valor === null}>
                  {valor ?? 'Aguardando integração'}
                </strong>
              </div>
            ))}
          </div>
          <p className="frota-cal-nota">
            <Icone nome="info" tamanho={16} />
            Oficina e dias em manutenção aguardam integração. Primeiro registro observado não conta
            como inclusão. Inspeções demonstrativas são identificadas nos eventos.
          </p>
          <div className="frota-cal-navegacao">
            <div>
              <button
                className="equip-botao-icone"
                type="button"
                onClick={() => navegar(-1)}
                aria-label="Período anterior"
              >
                ‹
              </button>
              <h3>{titulo}</h3>
              <button
                className="equip-botao-icone"
                type="button"
                onClick={() => navegar(1)}
                aria-label="Próximo período"
              >
                ›
              </button>
            </div>
            <button
              className="equip-botao equip-botao-secundario"
              type="button"
              onClick={() => {
                definirReferencia(hoje)
                definirDiaSelecionado(hoje)
              }}
            >
              Hoje
            </button>
          </div>
          <ul className="frota-cal-legenda" aria-label="Tipos de eventos">
            {legenda.map((item) => (
              <li key={item.tipo} data-tipo={item.tipo}>
                <i />
                {item.rotulo}
              </li>
            ))}
          </ul>
          {visualizacao === 'ano' ? (
            <div className="frota-cal-ano">
              {mesesDoAno.map((mes) => (
                <section
                  className="frota-cal-mini"
                  key={mes}
                  aria-label={mesAno.format(dataCalendario(mes))}
                >
                  <button
                    className="equip-link"
                    type="button"
                    onClick={() => {
                      definirReferencia(mes)
                      definirVisualizacao('mes')
                      definirDiaSelecionado(undefined)
                    }}
                  >
                    {mesAno.format(dataCalendario(mes))}
                  </button>
                  <div className="frota-cal-semana" aria-hidden="true">
                    {semana.map((dia) => (
                      <span key={dia}>{dia[0]}</span>
                    ))}
                  </div>
                  <div className="frota-cal-grade">
                    {diasDoMes(mes).map((dia) => renderDia(dia, mes.slice(0, 7), true))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div
              className="frota-cal-quadro"
              data-modo={visualizacao}
              tabIndex={0}
              role="group"
              aria-label="Dias do calendário"
            >
              <div className="frota-cal-semana" aria-hidden="true">
                {semana.map((dia) => (
                  <span key={dia}>{dia}</span>
                ))}
              </div>
              <div className="frota-cal-grade">
                {diasVisiveis.map((dia) => renderDia(dia, referencia.slice(0, 7)))}
              </div>
            </div>
          )}
          <section className="frota-cal-detalhe" aria-label="Eventos do dia" aria-live="polite">
            <h3>
              {diaSelecionado
                ? dataLonga.format(dataCalendario(diaSelecionado))
                : 'Selecione um dia no calendário'}
            </h3>
            {!diaSelecionado ? (
              <p>Consulte o equipamento e os detalhes de cada evento.</p>
            ) : eventosDoDia.length === 0 ? (
              <p>Nenhum evento registrado neste dia e recorte.</p>
            ) : (
              <ul>
                {eventosDoDia.map((item) => (
                  <EventoDoDia key={item.id} evento={item} />
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </section>
  )
}

function EventoDoDia({ evento }: { evento: EventoFrota }) {
  return (
    <li data-tipo={evento.tipo}>
      <span className="frota-cal-hora">{hora.format(new Date(evento.inicio))}</span>
      <div>
        <strong>
          {evento.equipamento.frota} · {evento.titulo}
        </strong>
        <p>{evento.descricao}</p>
        <small>{evento.exemplo ? 'Exemplo demonstrativo' : 'Registro deste dispositivo'}</small>
      </div>
    </li>
  )
}
