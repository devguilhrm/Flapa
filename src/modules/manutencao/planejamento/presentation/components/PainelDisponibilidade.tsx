import '../styles/ManutencaoPagina.css'
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react'
import { mantenedoresManutencao as mantenedores } from '../../../../../app/composicao/agenda'
import { Icone } from '../../../../../components/Icone'
import { SetaAccordion } from '../../../../../components/layout/SetaAccordion'
import type { Agendamento } from '../../../../inspecoes/api/domain'
import type { OrdemManutencao } from '../../domain/dados'
import { diaSaoPaulo, somarDias } from '../../domain/datas'
import type { FeedbackAgenda } from '../feedback'
import { useTelaCheiaAgenda } from '../hooks/useTelaCheiaAgenda'
import '../styles/AgendaTelaCheia.css'
import { ConfirmacaoAgenda } from './ConfirmacaoAgenda'
import { FiltroPeriodoAgenda } from './FiltroPeriodoAgenda'
import { QuadroEquipe } from './QuadroEquipe'

const formatoDia = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'short',
  day: '2-digit',
  month: 'short',
  timeZone: 'UTC',
})
const mostrarDia = (dia: string) => formatoDia.format(new Date(`${dia}T12:00:00Z`))

export function PainelDisponibilidade({
  ordens,
  inspecoes = [],
  mover,
  agendar,
  remover,
  aoAtualizar,
  feedback,
}: {
  ordens: OrdemManutencao[]
  inspecoes?: Agendamento[]
  mover: (id: string, inicio: string, inspecao?: boolean) => boolean
  agendar: (
    nova: Pick<OrdemManutencao, 'mantenedorId' | 'equipamento' | 'atividade' | 'inicio' | 'fim'>,
  ) => boolean
  remover: (id: string, inspecao?: boolean) => boolean
  aoAtualizar: () => void
  feedback?: FeedbackAgenda
}) {
  const [primeiroDia, definirPrimeiroDia] = useState(() => diaSaoPaulo())
  const [mantenedorId, definirMantenedor] = useState(mantenedores[0].id)
  const [equipamento, definirEquipamento] = useState('')
  const [atividade, definirAtividade] = useState('')
  const [mensagem, definirMensagem] = useState('')
  const [inicio, definirInicio] = useState(() => `${diaSaoPaulo()}T08:00`)
  const [fim, definirFim] = useState(() => `${diaSaoPaulo()}T10:00`)
  const telaCheia = useTelaCheiaAgenda()
  const [reservaAberta, definirReservaAberta] = useState(false)
  const [recolhida, definirRecolhida] = useState(false)
  const idConteudo = useId()
  const focarAoExpandir = useRef(false)
  const dialogoReserva = useRef<HTMLDialogElement>(null)
  const gatilhoReserva = useRef<HTMLButtonElement>(null)
  const dias = useMemo(
    () => Array.from({ length: 7 }, (_, indice) => somarDias(primeiroDia, indice)),
    [primeiroDia],
  )
  const ocupados = useMemo(
    () =>
      ordens.filter(
        (ordem) => ordem.inicio.slice(0, 10) >= dias[0] && ordem.inicio.slice(0, 10) <= dias[6],
      ),
    [ordens, dias],
  )

  function focarReserva() {
    const formulario = telaCheia.raiz.current?.querySelector<HTMLFormElement>('#equipe-nova-ordem')
    formulario?.scrollIntoView({ block: 'start' })
    formulario?.querySelector('select')?.focus({ preventScroll: true })
  }

  useEffect(() => {
    if (!recolhida && focarAoExpandir.current) {
      focarAoExpandir.current = false
      focarReserva()
    }
  }, [recolhida])

  useEffect(() => {
    if (!telaCheia.ativa) {
      definirReservaAberta(false)
      return
    }
    if (!reservaAberta) return
    const dialogo = dialogoReserva.current
    if (dialogo?.showModal) dialogo.showModal()
    else dialogo?.setAttribute('open', '')
    return () => {
      dialogo?.close?.()
      gatilhoReserva.current?.focus({ preventScroll: true })
    }
  }, [telaCheia.ativa, reservaAberta])

  function reservar() {
    if (telaCheia.ativa) {
      definirReservaAberta(true)
      return
    }
    if (recolhida) {
      focarAoExpandir.current = true
      definirRecolhida(false)
    } else focarReserva()
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const salvo = agendar({ mantenedorId, equipamento, atividade, inicio, fim })
    if (salvo) {
      definirEquipamento('')
      definirAtividade('')
      definirPrimeiroDia(inicio.slice(0, 10))
      definirMensagem('Ordem agendada neste dispositivo.')
      definirReservaAberta(false)
    }
  }

  const formulario = (
    <form
      id="equipe-nova-ordem"
      className="manutencao-formulario equipe-nova-ordem"
      hidden={recolhida}
      aria-labelledby="equipe-ordem-titulo"
      onSubmit={enviar}
    >
      <header className="equipe-form-cabecalho">
        <div>
          <span className="manutencao-sobrelinha">NOVA ORDEM</span>
          <h2 id="equipe-ordem-titulo">Reservar horário</h2>
        </div>
        <p>
          Escolha o responsável, a atividade e o intervalo. Horários sobrepostos para o mesmo
          mantenedor são bloqueados.
        </p>
      </header>
      <div className="equipe-form-campos">
        <label>
          Mantenedor
          <select
            value={mantenedorId}
            onChange={(evento) => definirMantenedor(evento.target.value)}
          >
            {mantenedores.map((pessoa) => (
              <option value={pessoa.id} key={pessoa.id}>
                {pessoa.nome} · {pessoa.especialidade}
              </option>
            ))}
          </select>
        </label>
        <label>
          Equipamento
          <input
            required
            maxLength={80}
            value={equipamento}
            onChange={(evento) => definirEquipamento(evento.target.value)}
            placeholder="Ex.: Escavadeira 203"
          />
        </label>
        <label>
          Atividade
          <input
            required
            maxLength={100}
            value={atividade}
            onChange={(evento) => definirAtividade(evento.target.value)}
            placeholder="Ex.: Revisão hidráulica"
          />
        </label>
      </div>
      {telaCheia.ativa && feedback?.erro && (
        <p className="agenda-erro t-erro-formulario" role="alert">
          {feedback.erro}
        </p>
      )}
      <div className="equipe-form-rodape">
        <div className="manutencao-form-datas">
          <label>
            Início
            <input
              required
              type="datetime-local"
              value={inicio}
              onChange={(evento) => definirInicio(evento.target.value)}
            />
          </label>
          <label>
            Término
            <input
              required
              type="datetime-local"
              value={fim}
              onChange={(evento) => definirFim(evento.target.value)}
            />
          </label>
        </div>
        <button className="button primary" type="submit">
          <Icone nome="mais" tamanho={18} />
          Agendar ordem
        </button>
        {telaCheia.ativa && (
          <button
            className="button secondary"
            type="button"
            onClick={() => definirReservaAberta(false)}
          >
            Cancelar
          </button>
        )}
      </div>
      <p className="manutencao-nota">Ordens novas ficam salvas apenas neste navegador.</p>
      {!feedback && (
        <p className="manutencao-resultado" role="status" aria-live="polite">
          {mensagem}
        </p>
      )}
    </form>
  )

  return (
    <section
      ref={telaCheia.raiz}
      id="cronograma-equipe"
      className={`manutencao-secao equipe-disponibilidade${telaCheia.ativa ? ' equipe-tela-cheia' : ''}`}
      aria-labelledby="disponibilidade-titulo"
      data-recolhida={recolhida}
    >
      <div className="manutencao-planejamento">
        <div className="manutencao-agenda">
          <header className="manutencao-agenda-topo">
            <div className="equipe-cabecalho-texto">
              <span className="manutencao-sobrelinha">PLANEJAMENTO / EQUIPE</span>
              <h1 id="disponibilidade-titulo">Agenda da equipe</h1>
              <p>Consulte os compromissos e encontre um horário para a próxima atividade.</p>
            </div>
            <div className="equipe-cabecalho-acoes">
              {!telaCheia.ativa && (
                <button
                  className="button secondary equipe-recolher"
                  type="button"
                  aria-expanded={!recolhida}
                  aria-controls={idConteudo}
                  onClick={() => definirRecolhida(!recolhida)}
                >
                  <SetaAccordion aberta={!recolhida} />
                  {recolhida ? 'Expandir agenda' : 'Recolher agenda'}
                </button>
              )}
              <button
                ref={telaCheia.gatilho}
                className="button secondary equipe-expandir"
                type="button"
                aria-label={telaCheia.ativa ? 'Sair da tela cheia' : 'Tela cheia'}
                title={telaCheia.ativa ? 'Sair da tela cheia (Esc)' : 'Tela cheia'}
                aria-pressed={telaCheia.ativa}
                aria-controls="cronograma-equipe"
                onClick={() => {
                  definirRecolhida(false)
                  void telaCheia.alternar()
                }}
              >
                <Icone nome={telaCheia.ativa ? 'recolher' : 'expandir'} tamanho={18} />
                <span>{telaCheia.ativa ? 'Sair da tela cheia' : 'Tela cheia'}</span>
              </button>
              <button
                ref={gatilhoReserva}
                className="button primary equipe-reservar"
                type="button"
                onClick={reservar}
              >
                <Icone nome="mais" tamanho={18} />
                Reservar horário
              </button>
            </div>
          </header>
          <div id={idConteudo} className="equipe-agenda-conteudo" hidden={recolhida}>
            <div className="equipe-periodo">
              <div className="equipe-periodo-contexto">
                <Icone nome="calendario" tamanho={20} />
                <div>
                  <span>Período da agenda</span>
                  <strong>
                    {mostrarDia(dias[0])} – {mostrarDia(dias[6])}
                  </strong>
                </div>
              </div>
              <div className="equipe-periodo-acoes">
                <div
                  className="manutencao-semana-acoes"
                  role="group"
                  aria-label="Navegar entre semanas"
                >
                  <button
                    type="button"
                    onClick={() => definirPrimeiroDia(somarDias(primeiroDia, -7))}
                    aria-label="Semana anterior"
                  >
                    ←
                  </button>
                  <button type="button" onClick={() => definirPrimeiroDia(diaSaoPaulo())}>
                    Esta semana
                  </button>
                  <button
                    type="button"
                    onClick={() => definirPrimeiroDia(somarDias(primeiroDia, 7))}
                    aria-label="Próxima semana"
                  >
                    →
                  </button>
                </div>
                <FiltroPeriodoAgenda
                  primeiroDia={primeiroDia}
                  aoAlterarPrimeiroDia={definirPrimeiroDia}
                />
              </div>
            </div>
            <QuadroEquipe
              dias={dias}
              ordens={ocupados}
              inspecoes={inspecoes}
              mantenedores={mantenedores}
              mover={mover}
              remover={remover}
              aoAtualizar={aoAtualizar}
              aoConfirmar={feedback?.confirmar}
              retorno={feedback?.aviso?.desfeita ? feedback.aviso.alvo : undefined}
              telaCheia={telaCheia.ativa}
            />
          </div>
        </div>
        {telaCheia.ativa
          ? reservaAberta && (
              <dialog
                ref={dialogoReserva}
                className="equipe-editor equipe-reserva-dialogo"
                aria-labelledby="equipe-ordem-titulo"
                onCancel={(evento) => {
                  evento.preventDefault()
                  definirReservaAberta(false)
                }}
              >
                {formulario}
              </dialog>
            )
          : formulario}
      </div>
      {telaCheia.ativa && !reservaAberta && feedback?.erro && (
        <p className="manutencao-erro t-erro-formulario" role="alert">
          {feedback.erro}
        </p>
      )}
      {telaCheia.erro && (
        <p className="manutencao-erro" role="alert">
          {telaCheia.erro}
        </p>
      )}
      {feedback?.aviso && (
        <ConfirmacaoAgenda
          key={feedback.aviso.id}
          aviso={feedback.aviso}
          erro={feedback.erro}
          aoDesfazer={feedback.desfazer}
          aoFechar={feedback.dispensar}
        />
      )}
    </section>
  )
}
