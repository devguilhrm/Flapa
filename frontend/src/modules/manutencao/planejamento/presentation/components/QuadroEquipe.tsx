import { animate, stagger } from 'animejs'
import {
  memo,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react'
import type { Agendamento } from '../../../../inspecoes/api/domain'
import type { Mantenedor, OrdemManutencao } from '../../domain/dados'
import { diaSaoPaulo } from '../../domain/datas'
import { janelasSemAgendamento, minutosDoDia } from '../../domain/janelas-agenda'
import type { AlvoAgenda } from '../feedback'
import '../styles/QuadroEquipe.css'
import { AvatarTecnico } from './AvatarTecnico'
import { DivisorHorario } from './DivisorHorario'
import { EditorAgendaEquipe, type EdicaoEquipe } from './EditorAgendaEquipe'
import { SugestoesHorario } from './SugestoesHorario'

type Cartao = {
  id: string
  inicio: string
  titulo: string
  atividade: string
  pessoa: string
  concluida: boolean
  inspecao: boolean
  removivel?: boolean
  duracao: number
}
type Pessoa = { id: string; nome: string; funcao: string }
type AlvoHorario = { chave: string; dia: string; horario: string }
type Ponto = { x: number; y: number }

const diaSemana = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', timeZone: 'UTC' })
const dataCurta = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  timeZone: 'UTC',
})
const dataCompleta = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full', timeZone: 'UTC' })
const dataDoDia = (dia: string) => new Date(`${dia}T12:00:00Z`)
const hora = (minutos: number) =>
  `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`
const chaveDoCartao = (item: Cartao) => `${item.inspecao ? 'inspecao' : 'ordem'}-${item.id}`

function alternarRecolhimento<T>(atuais: Set<T>, chave: T) {
  const proximos = new Set(atuais)
  if (!proximos.delete(chave)) proximos.add(chave)
  return proximos
}

export const QuadroEquipe = memo(function QuadroEquipe({
  dias,
  ordens,
  inspecoes,
  mantenedores,
  mover,
  remover,
  aoAtualizar,
  aoConfirmar,
  retorno,
  telaCheia = false,
  central,
}: {
  central?: {
    editar: (item: Agendamento, inicio?: string) => void
    novo: (pessoa: Mantenedor, dia: string, hora: string, duracao: number) => void
    cancelar: (item: Agendamento) => void
  }
  dias: string[]
  ordens: OrdemManutencao[]
  inspecoes: Agendamento[]
  mantenedores: Mantenedor[]
  mover: (id: string, inicio: string, inspecao?: boolean) => boolean
  remover: (id: string, inspecao?: boolean) => boolean
  aoAtualizar?: () => void
  aoConfirmar?: (titulo: string, desfazer?: () => void, alvo?: AlvoAgenda) => void
  retorno?: AlvoAgenda
  telaCheia?: boolean
}) {
  const [filtro, definirFiltro] = useState('')
  const [setor, definirSetor] = useState('')
  const [diaSelecionado, definirDiaSelecionado] = useState('')
  const [arrastando, definirArrastando] = useState<Cartao | null>(null)
  const [destino, definirDestino] = useState<AlvoHorario | null>(null)
  const [edicao, definirEdicao] = useState<Cartao | null>(null)
  const [editor, definirEditor] = useState<EdicaoEquipe | null>(null)
  const [novoInicio, definirNovoInicio] = useState('')
  const [mensagem, definirMensagem] = useState('')
  const [faixasRecolhidas, definirFaixasRecolhidas] = useState(new Set<number>())
  const [cartoesRecolhidos, definirCartoesRecolhidos] = useState(new Set<string>())
  const [larguraHorario, definirLarguraHorario] = useState(84)
  const idGrade = useId()
  const corpo = useRef<HTMLTableSectionElement>(null)
  const gatilho = useRef<HTMLButtonElement>(null)
  const arrasteToque = useRef<{ ponteiro: number; elemento: HTMLElement; origem: Ponto } | null>(
    null,
  )
  const pegada = useRef<Ponto | null>(null)
  const encaixe = useRef<{ chave: string; inicio: string; de?: Ponto } | null>(null)
  const animacao = useRef<Animation | null>(null)
  const semana = dias[0]
  const hoje = diaSaoPaulo()
  const diaEmFoco = dias.includes(diaSelecionado)
    ? diaSelecionado
    : dias.includes(hoje)
      ? hoje
      : dias[0]
  const registros = inspecoes.filter(
    (item) => dias.includes(item.programadaPara.slice(0, 10)) && item.situacao !== 'CANCELADA',
  )
  function chaveDoInspetor(nome: string) {
    const mantenedor = mantenedores.find(
      (item) =>
        item.nome.trim().toLocaleLowerCase('pt-BR') === nome.trim().toLocaleLowerCase('pt-BR'),
    )
    return mantenedor ? `ordem:${mantenedor.id}` : `inspecao:${nome}`
  }
  const pessoas: Pessoa[] = [
    ...mantenedores.map((item) => ({
      id: `ordem:${item.id}`,
      nome: item.nome,
      funcao: item.especialidade,
    })),
    ...[...new Set(registros.filter((item) => !item.central).map((item) => item.inspetor))]
      .sort((a, b) => a.localeCompare(b, 'pt-BR'))
      .filter((nome) => chaveDoInspetor(nome).startsWith('inspecao:'))
      .map((nome) => ({ id: `inspecao:${nome}`, nome, funcao: 'Inspeções' })),
  ]
  const setores = [...new Set(mantenedores.map((item) => item.especialidade))].sort((a, b) =>
    a.localeCompare(b, 'pt-BR'),
  )
  const pessoasDoSetor = setor
    ? pessoas.filter((item) => item.id.startsWith('ordem:') && item.funcao === setor)
    : pessoas
  const filtroAtivo = pessoasDoSetor.some((item) => item.id === filtro) ? filtro : ''
  const visiveis = filtroAtivo
    ? pessoasDoSetor.filter((item) => item.id === filtroAtivo)
    : pessoasDoSetor
  const celulas = new Map<string, Cartao[]>()
  const cartoes: Cartao[] = [
    ...ordens.map((item) => ({
      id: item.id,
      inicio: item.inicio,
      titulo: item.equipamento,
      atividade: item.atividade,
      pessoa: `ordem:${item.mantenedorId}`,
      concluida: false,
      inspecao: false,
      removivel: item.origem === 'local',
      duracao: minutosDoDia(item.fim) - minutosDoDia(item.inicio),
    })),
    ...registros.map((item) => ({
      id: item.id,
      inicio: item.programadaPara.slice(0, 16),
      titulo: item.frota,
      atividade: item.central
        ? `${item.checklist} · ${item.central.naoConformidadeId ? 'Ocorrência' : 'Rotina'}`
        : item.checklist,
      pessoa: item.central ? `ordem:${item.central.responsavelId}` : chaveDoInspetor(item.inspetor),
      concluida: item.situacao === 'ATENDIDA',
      inspecao: true,
      removivel: item.situacao === 'PENDENTE',
      duracao: item.duracaoMinutos,
    })),
  ]
  for (const cartao of cartoes.sort((a, b) => a.inicio.localeCompare(b.inicio))) {
    const chave = `${cartao.pessoa}/${cartao.inicio.slice(0, 10)}`
    const itens = celulas.get(chave) ?? []
    itens.push(cartao)
    celulas.set(chave, itens)
  }

  const exibidos = cartoes.filter(
    (item) =>
      dias.includes(item.inicio.slice(0, 10)) &&
      visiveis.some((pessoa) => pessoa.id === item.pessoa),
  )
  const primeiraHora = Math.min(
    8,
    ...exibidos.map((item) => Math.floor(minutosDoDia(item.inicio) / 60)),
  )
  const ultimaHora = Math.min(
    24,
    Math.max(
      18,
      ...exibidos.map((item) => Math.ceil((minutosDoDia(item.inicio) + item.duracao) / 60)),
    ),
  )
  const horarios = Array.from(
    { length: ultimaHora - primeiraHora },
    (_, indice) => (primeiraHora + indice) * 60,
  )

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const linhas = Array.from(corpo.current?.rows ?? []).slice(0, 12)
    if (media?.matches || linhas.length === 0) return
    // Entrada escalonada inspirada no AnimatedList, aplicada às linhas sem alterar a semântica da tabela.
    const entrada = animate(linhas, {
      opacity: [0.6, 1],
      delay: stagger(12),
      duration: 180,
      ease: 'out(2)',
    })
    const restaurar = () => entrada.revert()
    media?.addEventListener('change', restaurar)
    return () => {
      media?.removeEventListener('change', restaurar)
      restaurar()
    }
  }, [semana, filtro])

  useLayoutEffect(() => {
    const pendente = encaixe.current
    encaixe.current = null
    if (!pendente || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const cartao = Array.from(
      corpo.current?.querySelectorAll<HTMLElement>('[data-cartao]') ?? [],
    ).find(
      (elemento) =>
        elemento.dataset.cartao === pendente.chave && elemento.dataset.inicio === pendente.inicio,
    )
    if (!cartao?.animate) return
    const caixa = cartao.getBoundingClientRect()
    const de = pendente.de ?? { x: caixa.left, y: caixa.top - 12 }
    // Limita o trajeto se a mudança deslocar as linhas da tabela.
    const x = Math.max(-96, Math.min(96, de.x - caixa.left))
    const y = Math.max(-96, Math.min(96, de.y - caixa.top))
    const estilo = getComputedStyle(cartao)
    const escala = estilo.getPropertyValue('--reorder-lift').trim()
    const inclinacao = estilo.getPropertyValue('--reorder-tilt').trim()
    animacao.current?.cancel()
    animacao.current = cartao.animate(
      [
        { transform: `translate(${x}px,${y}px) scale(${escala}) rotate(${inclinacao})` },
        { transform: 'none' },
      ],
      {
        duration: parseFloat(estilo.getPropertyValue('--reorder-drop')),
        easing: estilo.getPropertyValue('--reorder-ease').trim(),
      },
    )
  })
  useEffect(() => () => animacao.current?.cancel(), [])

  function transferir(cartao: Cartao, inicio: string, cursor?: Ponto) {
    const programacao =
      central && cartao.inspecao ? inspecoes.find((item) => item.id === cartao.id) : undefined
    if (central && programacao) {
      central.editar(programacao, inicio)
      return false
    }
    if (!mover(cartao.id, inicio, cartao.inspecao)) {
      definirMensagem('Movimentação não realizada. Confira o aviso da página.')
      return false
    }
    encaixe.current = {
      chave: chaveDoCartao(cartao),
      inicio,
      de:
        cursor && pegada.current
          ? { x: cursor.x - pegada.current.x, y: cursor.y - pegada.current.y }
          : undefined,
    }
    definirMensagem(
      `${cartao.titulo} movido para ${dataCurta.format(dataDoDia(inicio.slice(0, 10)))} às ${inicio.slice(11, 16)}.`,
    )
    return true
  }

  function limparArraste() {
    arrasteToque.current?.elemento.style.removeProperty('--reorder-x')
    arrasteToque.current?.elemento.style.removeProperty('--reorder-y')
    arrasteToque.current = null
    pegada.current = null
    definirArrastando(null)
    definirDestino(null)
  }

  function iniciarArraste(item: Cartao, elemento: HTMLElement, x: number, y: number) {
    animacao.current?.cancel()
    const caixa = elemento.getBoundingClientRect()
    pegada.current = { x: x - caixa.left, y: y - caixa.top }
    definirArrastando(item)
  }

  function mostrarDestino(alvo: AlvoHorario | null) {
    definirDestino((atual) => (atual?.chave === alvo?.chave ? atual : alvo))
  }

  function alvoDoToque(evento: PointerEvent<HTMLButtonElement>): AlvoHorario | null {
    const elemento = document
      .elementFromPoint(evento.clientX, evento.clientY)
      ?.closest<HTMLElement>('.equipe-celula-horario')
    const dia = elemento?.dataset.dia
    const horario = elemento?.dataset.hora
    return dia && horario
      ? { dia, horario, chave: `${dia}/${minutosDoDia(`${dia}T${horario}`)}` }
      : null
  }

  function abrirEditor(item: Cartao, botao: HTMLButtonElement) {
    const inspecao = inspecoes.find((registro) => registro.id === item.id)
    const ordem = ordens.find((registro) => registro.id === item.id)
    gatilho.current = botao
    if (item.inspecao && inspecao) {
      if (central) central.editar(inspecao)
      else definirEditor({ tipo: 'inspecao', item: inspecao })
    }
    if (!item.inspecao && ordem) definirEditor({ tipo: 'ordem', item: ordem })
  }

  function fecharEdicao() {
    definirEdicao(null)
    definirEditor(null)
    requestAnimationFrame(() =>
      (gatilho.current?.isConnected
        ? gatilho.current
        : corpo.current?.closest<HTMLElement>('.equipe-matriz')
      )?.focus(),
    )
  }

  return (
    <div className="equipe-quadro">
      <div className="equipe-barra">
        <label>
          Setor
          <select
            value={setor}
            onChange={(evento) => {
              definirSetor(evento.target.value)
              definirFiltro('')
            }}
          >
            <option value="">Todos os setores</option>
            {setores.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label>
          Responsável
          <select value={filtroAtivo} onChange={(evento) => definirFiltro(evento.target.value)}>
            <option value="">Todos da equipe</option>
            {pessoasDoSetor.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nome} · {item.funcao}
              </option>
            ))}
          </select>
        </label>
        <label className="equipe-seletor-dia">
          Dia exibido
          <select
            value={dias.includes(diaSelecionado) ? diaSelecionado : ''}
            onChange={(evento) => definirDiaSelecionado(evento.target.value)}
          >
            <option value="">Semana / dia atual</option>
            {dias.map((dia) => (
              <option key={dia} value={dia}>
                {dataCompleta.format(dataDoDia(dia))}
              </option>
            ))}
          </select>
        </label>
        {telaCheia && (
          <label className="equipe-atalho-hora">
            Ir para horário
            <select
              defaultValue=""
              onChange={(evento) => {
                const faixa = evento.target.value
                const matriz = corpo.current?.closest<HTMLElement>('.equipe-matriz')
                const linha = Array.from(corpo.current?.rows ?? []).find(
                  (item) => item.dataset.faixa === faixa,
                )
                const cabecalho = matriz?.querySelector('thead')
                if (matriz && linha)
                  matriz.scrollTop = linha.offsetTop - (cabecalho?.offsetHeight ?? 0)
                evento.currentTarget.value = ''
              }}
            >
              <option value="">Selecionar horário</option>
              {horarios.map((minuto) => (
                <option value={hora(minuto)} key={minuto}>
                  {hora(minuto)}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <div className="equipe-contexto-quadro">
        <p>Programação semanal</p>
        <ul className="equipe-legenda" aria-label="Status dos agendamentos">
          <li>Ordem</li>
          <li>Inspeção prevista</li>
          <li>Inspeção realizada</li>
        </ul>
      </div>
      {editor && (
        <EditorAgendaEquipe
          edicao={editor}
          aoFechar={fecharEdicao}
          aoSalvar={(desfazer) => {
            aoAtualizar?.()
            aoConfirmar?.(
              editor.tipo === 'nova' ? 'Inspeção agendada' : 'Agendamento atualizado',
              desfazer,
              editor.tipo !== 'nova'
                ? { id: editor.item.id, inspecao: editor.tipo === 'inspecao' }
                : undefined,
            )
            definirMensagem(
              editor.tipo === 'nova' ? 'Inspeção agendada.' : 'Agendamento atualizado.',
            )
            fecharEdicao()
          }}
        />
      )}
      {edicao && (
        <form
          className="equipe-mover"
          aria-label="Reagendar cartão"
          onKeyDown={(evento) => {
            if (evento.key === 'Escape') fecharEdicao()
          }}
          onSubmit={(evento) => {
            evento.preventDefault()
            if (transferir(edicao, novoInicio)) fecharEdicao()
          }}
        >
          <strong>Mover {edicao.titulo}</strong>
          <label>
            Novo início
            <input
              required
              type="datetime-local"
              value={novoInicio}
              onChange={(evento) => definirNovoInicio(evento.target.value)}
              autoFocus
            />
          </label>
          <button className="button primary" type="submit">
            Salvar horário
          </button>
          <button className="button secondary" type="button" onClick={fecharEdicao}>
            Cancelar
          </button>
        </form>
      )}
      <div
        className="equipe-matriz"
        data-dia-unico={dias.includes(diaSelecionado)}
        data-arrastando={!!arrastando}
        role="region"
        aria-label="Agenda semanal por horário"
        onDragLeave={(evento) => {
          if (!arrastando) return
          if (
            !(evento.relatedTarget instanceof Node) ||
            !evento.currentTarget.contains(evento.relatedTarget)
          )
            mostrarDestino(null)
        }}
        style={{ '--equipe-largura-horario': `${larguraHorario}px` } as CSSProperties}
        tabIndex={0}
      >
        <table id={idGrade}>
          <thead>
            <tr>
              <th scope="col" className="equipe-coluna-horario" aria-label="Horário">
                Horário
                <DivisorHorario
                  idGrade={idGrade}
                  largura={larguraHorario}
                  aoRedimensionar={definirLarguraHorario}
                />
              </th>
              {dias.map((dia) => (
                <th
                  key={dia}
                  scope="col"
                  data-hoje={dia === hoje}
                  data-dia-ativo={dia === diaEmFoco}
                >
                  <time dateTime={dia} aria-label={dataCompleta.format(dataDoDia(dia))}>
                    <span>{diaSemana.format(dataDoDia(dia)).replace('.', '')}</span>
                    <strong>{dataCurta.format(dataDoDia(dia))}</strong>
                  </time>
                  {dia === hoje && <small>Hoje</small>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody ref={corpo}>
            {horarios.map((minuto) => {
              const recolhida = faixasRecolhidas.has(minuto)
              return (
                <tr key={minuto} data-faixa={hora(minuto)} data-recolhida={recolhida}>
                  <th scope="row" className="equipe-hora-lateral">
                    <button
                      className="equipe-hora-controle"
                      type="button"
                      aria-expanded={!recolhida}
                      onClick={() =>
                        definirFaixasRecolhidas((atuais) => alternarRecolhimento(atuais, minuto))
                      }
                    >
                      <time>{hora(minuto)}</time>
                      <span className="equipe-hora-chevron" aria-hidden="true" />
                    </button>
                  </th>
                  {dias.map((dia) => {
                    const chave = `${dia}/${minuto}`
                    const doDia = cartoes.filter(
                      (item) =>
                        item.inicio.startsWith(dia) &&
                        visiveis.some((pessoa) => pessoa.id === item.pessoa),
                    )
                    const itens = doDia.filter(
                      (item) => Math.floor(minutosDoDia(item.inicio) / 60) * 60 === minuto,
                    )
                    const emCurso = doDia.filter(
                      (item) =>
                        minutosDoDia(item.inicio) < minuto &&
                        minutosDoDia(item.inicio) + item.duracao > minuto,
                    )
                    const livres = visiveis
                      .filter((pessoa) => pessoa.id.startsWith('ordem:'))
                      .flatMap((pessoa) => {
                        const ocupacoes = (celulas.get(`${pessoa.id}/${dia}`) ?? []).map(
                          (item) => ({ inicio: minutosDoDia(item.inicio), duracao: item.duracao }),
                        )
                        return janelasSemAgendamento(ocupacoes).flatMap((janela) => {
                          const inicio = Math.max(minuto, janela.inicio)
                          const fim = Math.min(minuto + 60, janela.fim)
                          return fim - inicio >= 5 ? [{ inicio, fim, pessoa }] : []
                        })
                      })
                    const janelas = [
                      ...new Map(
                        livres.map((item) => [
                          `${item.inicio}/${item.fim}`,
                          { inicio: item.inicio, fim: item.fim },
                        ]),
                      ).values(),
                    ]
                    return (
                      <td
                        key={dia}
                        data-dia={dia}
                        data-hora={hora(minuto)}
                        data-dia-ativo={dia === diaEmFoco}
                        data-hoje={dia === hoje}
                        data-destino={destino?.chave === chave}
                        className="equipe-celula-horario"
                        onDragOver={(evento) => {
                          if (!arrastando) return
                          evento.preventDefault()
                          evento.dataTransfer.dropEffect = 'move'
                          mostrarDestino({ chave, dia, horario: hora(minuto) })
                        }}
                        onDrop={(evento) => {
                          if (!arrastando) return
                          evento.preventDefault()
                          transferir(arrastando, `${dia}T${hora(minuto)}`, {
                            x: evento.clientX,
                            y: evento.clientY,
                          })
                          limparArraste()
                        }}
                      >
                        {recolhida ? (
                          <span className="equipe-faixa-resumo">
                            {itens.length + emCurso.length > 0
                              ? `${itens.length + emCurso.length} em agenda`
                              : janelas.length > 0
                                ? 'Livre'
                                : '—'}
                          </span>
                        ) : (
                          <>
                            {itens.map((item) => {
                              const chaveCartao = chaveDoCartao(item)
                              const detalhesAbertos = !cartoesRecolhidos.has(chaveCartao)
                              const idDetalhes = `${idGrade}-${chaveCartao}`
                              const emArraste =
                                arrastando !== null && chaveDoCartao(arrastando) === chaveCartao
                              return (
                                <article
                                  key={chaveCartao}
                                  className="equipe-cartao t-reorder-item"
                                  data-tipo={item.inspecao ? 'inspecao' : 'ordem'}
                                  data-cartao={chaveCartao}
                                  data-inicio={item.inicio}
                                  data-arraste-toque={emArraste && !!arrasteToque.current}
                                  data-restaurado={
                                    retorno?.id === item.id && retorno.inspecao === item.inspecao
                                  }
                                  data-concluida={item.concluida}
                                  data-arrastando={emArraste}
                                  draggable={!item.concluida}
                                  onDragStart={(evento) => {
                                    evento.dataTransfer.setData('text/plain', item.id)
                                    evento.dataTransfer.effectAllowed = 'move'
                                    iniciarArraste(
                                      item,
                                      evento.currentTarget,
                                      evento.clientX,
                                      evento.clientY,
                                    )
                                  }}
                                  onDragEnd={limparArraste}
                                >
                                  <div className="equipe-cartao-topo">
                                    <button
                                      className="equipe-hora-tag"
                                      type="button"
                                      aria-expanded={detalhesAbertos}
                                      aria-controls={idDetalhes}
                                      aria-label={`Detalhes de ${item.titulo}, ${item.inicio.slice(11, 16)}–${hora(minutosDoDia(item.inicio) + item.duracao)}`}
                                      onClick={() =>
                                        definirCartoesRecolhidos((atuais) =>
                                          alternarRecolhimento(atuais, chaveCartao),
                                        )
                                      }
                                    >
                                      <time dateTime={item.inicio}>
                                        {item.inicio.slice(11, 16)}–
                                        {hora(minutosDoDia(item.inicio) + item.duracao)}
                                      </time>
                                      <span className="equipe-hora-chevron" aria-hidden="true" />
                                    </button>
                                    <span>
                                      {item.concluida
                                        ? '✓ Realizada'
                                        : item.inspecao
                                          ? 'Inspeção'
                                          : 'Ordem'}
                                    </span>
                                  </div>
                                  <strong>{item.titulo}</strong>
                                  <div
                                    id={idDetalhes}
                                    className="equipe-cartao-detalhes"
                                    hidden={!detalhesAbertos}
                                  >
                                    <p>{item.atividade}</p>
                                    <div className="equipe-cartao-pessoa">
                                      <AvatarTecnico identificador={item.pessoa} />
                                      <span>
                                        {pessoas.find((pessoa) => pessoa.id === item.pessoa)?.nome}
                                      </span>
                                    </div>
                                    {!item.concluida && (
                                      <div className="equipe-acoes">
                                        <button
                                          type="button"
                                          onClick={(evento) =>
                                            abrirEditor(item, evento.currentTarget)
                                          }
                                          aria-label={`Editar ${item.titulo}`}
                                        >
                                          Editar
                                        </button>
                                        <button
                                          type="button"
                                          onClick={(evento) => {
                                            gatilho.current = evento.currentTarget
                                            definirEdicao(item)
                                            definirNovoInicio(item.inicio)
                                          }}
                                          aria-label={`Mover ${item.titulo}`}
                                        >
                                          Mover
                                        </button>
                                        <button
                                          type="button"
                                          className="equipe-arrastar-toque"
                                          aria-label={`Arrastar ${item.titulo}`}
                                          onClick={(evento) => {
                                            if (evento.detail !== 0) return
                                            gatilho.current = evento.currentTarget
                                            definirEdicao(item)
                                            definirNovoInicio(item.inicio)
                                          }}
                                          onPointerDown={(evento) => {
                                            if (
                                              arrasteToque.current ||
                                              (evento.pointerType !== 'touch' &&
                                                evento.pointerType !== 'pen')
                                            )
                                              return
                                            const cartao =
                                              evento.currentTarget.closest<HTMLElement>(
                                                '[data-cartao]',
                                              )
                                            if (!cartao) return
                                            evento.currentTarget.setPointerCapture(evento.pointerId)
                                            arrasteToque.current = {
                                              ponteiro: evento.pointerId,
                                              elemento: cartao,
                                              origem: { x: evento.clientX, y: evento.clientY },
                                            }
                                            iniciarArraste(
                                              item,
                                              cartao,
                                              evento.clientX,
                                              evento.clientY,
                                            )
                                          }}
                                          onPointerMove={(evento) => {
                                            const toque = arrasteToque.current
                                            if (toque?.ponteiro !== evento.pointerId) return
                                            toque.elemento.style.setProperty(
                                              '--reorder-x',
                                              `${evento.clientX - toque.origem.x}px`,
                                            )
                                            toque.elemento.style.setProperty(
                                              '--reorder-y',
                                              `${evento.clientY - toque.origem.y}px`,
                                            )
                                            mostrarDestino(alvoDoToque(evento))
                                          }}
                                          onPointerUp={(evento) => {
                                            if (arrasteToque.current?.ponteiro !== evento.pointerId)
                                              return
                                            const alvo = alvoDoToque(evento)
                                            if (alvo)
                                              transferir(item, `${alvo.dia}T${alvo.horario}`, {
                                                x: evento.clientX,
                                                y: evento.clientY,
                                              })
                                            limparArraste()
                                          }}
                                          onPointerCancel={limparArraste}
                                          onLostPointerCapture={limparArraste}
                                        >
                                          ↕
                                        </button>
                                        {item.removivel && (
                                          <button
                                            type="button"
                                            className="equipe-acao-remover"
                                            onClick={() => {
                                              const programacao =
                                                central &&
                                                inspecoes.find(
                                                  (registro) => registro.id === item.id,
                                                )
                                              if (central && programacao) {
                                                central.cancelar(programacao)
                                                return
                                              }
                                              if (remover(item.id, item.inspecao))
                                                definirMensagem(
                                                  'Agendamento removido deste dispositivo.',
                                                )
                                            }}
                                            aria-label={`Remover ${item.titulo}`}
                                          >
                                            Remover
                                          </button>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </article>
                              )
                            })}
                            {emCurso.map((item) => (
                              <div
                                key={`${item.inspecao}/${item.id}`}
                                className="equipe-em-curso"
                                data-tipo={item.inspecao ? 'inspecao' : 'ordem'}
                                data-concluida={item.concluida}
                              >
                                <strong>{item.titulo}</strong>
                                <span>
                                  Em curso até {hora(minutosDoDia(item.inicio) + item.duracao)}
                                </span>
                                <small>
                                  {pessoas.find((pessoa) => pessoa.id === item.pessoa)?.nome}
                                </small>
                              </div>
                            ))}
                            {janelas.length > 0 && (
                              <div className="equipe-janelas">
                                <ul>
                                  {janelas.map((janela) => {
                                    const idJanela = `${chave}/${janela.inicio}/${janela.fim}`
                                    const sugestoes = livres
                                      .filter(
                                        (item) =>
                                          item.inicio <= janela.inicio && item.fim >= janela.fim,
                                      )
                                      .flatMap((item) =>
                                        mantenedores.filter(
                                          (pessoa) => `ordem:${pessoa.id}` === item.pessoa.id,
                                        ),
                                      )
                                    return (
                                      <li
                                        key={idJanela}
                                        className="equipe-alvo-horario"
                                        data-dia={dia}
                                        data-pessoa={arrastando?.pessoa}
                                        data-intervalo={idJanela}
                                        data-inicio={janela.inicio}
                                        data-fim={janela.fim}
                                      >
                                        <ul>
                                          <SugestoesHorario
                                            horario={`${hora(janela.inicio)}–${hora(janela.fim)}`}
                                            pessoas={sugestoes}
                                            aoAgendar={(profissional, botao) => {
                                              gatilho.current = botao
                                              if (central) {
                                                central.novo(
                                                  profissional,
                                                  dia,
                                                  hora(janela.inicio),
                                                  Math.min(30, janela.fim - janela.inicio),
                                                )
                                                return
                                              }
                                              definirEditor({
                                                tipo: 'nova',
                                                pessoa: profissional,
                                                dia,
                                                hora: hora(janela.inicio),
                                                duracao: Math.min(30, janela.fim - janela.inicio),
                                              })
                                            }}
                                          />
                                        </ul>
                                      </li>
                                    )
                                  })}
                                </ul>
                              </div>
                            )}
                          </>
                        )}
                        {destino?.chave === chave && (
                          <small className="equipe-previa-hora">Soltar às {destino.horario}</small>
                        )}
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="equipe-instrucao">
        Selecione um intervalo livre para agendar. Arraste para outro dia e horário ou use “Mover”.
        O responsável é preservado.
      </p>
      <p className="equipe-origem">
        Equipe e ordens iniciais demonstrativas. Alterações e novos agendamentos ficam neste
        navegador.
      </p>
      <p role="status" className="equipe-retorno">
        {mensagem}
      </p>
    </div>
  )
})
