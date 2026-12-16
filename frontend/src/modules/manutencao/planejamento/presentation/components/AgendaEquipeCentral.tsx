import { useEffect, useRef, useState } from 'react'
import { agendaCentral } from '../../../../../app/composicao/agenda'
import { CardAgenda } from '../../../../inspecoes/api/presentation/CardAgenda'
import { CancelamentoProgramacao } from '../../../../inspecoes/api/presentation/CancelamentoProgramacao'
import { FormularioAgendamento } from '../../../../inspecoes/api/presentation/FormularioAgendamento'
import type { Agendamento } from '../../../../inspecoes/api/domain'
import { instanteNoFuso } from '../../../../../lib/datetime'
import type { Mantenedor } from '../../domain/dados'
import { diaSaoPaulo, somarDias } from '../../domain/datas'
import { FiltroPeriodoAgenda } from './FiltroPeriodoAgenda'
import { QuadroEquipe } from './QuadroEquipe'
import { useTelaCheiaAgenda } from '../hooks/useTelaCheiaAgenda'
import { usePlanejamentoCentral } from '../hooks/usePlanejamentoCentral'
import '../styles/ManutencaoPagina.css'
import '../styles/AgendaTelaCheia.css'

type Editor =
  | { tipo: 'editar'; item: Agendamento; anterior: Agendamento }
  | { tipo: 'cancelar'; item: Agendamento }
  | {
      tipo: 'nova'
      dia: string
      horario?: string
      pessoa?: Mantenedor
      duracao?: number
    }
const formatarParede = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Recife',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
function segundaFeira(dia: string) {
  const data = new Date(`${dia}T12:00:00Z`)
  data.setUTCDate(data.getUTCDate() - ((data.getUTCDay() + 6) % 7))
  return data.toISOString().slice(0, 10)
}

export function AgendaEquipeCentral() {
  const [primeiroDia, definirPrimeiroDia] = useState(() => segundaFeira(diaSaoPaulo()))
  const estado = usePlanejamentoCentral(primeiroDia)
  const telaCheia = useTelaCheiaAgenda()
  const [editor, definirEditor] = useState<Editor | null>(null)
  const [aviso, definirAviso] = useState('')
  const [reversao, definirReversao] = useState<{ atual: Agendamento; anterior: Agendamento }>()
  const [erroReversao, definirErroReversao] = useState('')
  const [revertendo, definirRevertendo] = useState(false)
  const reversaoEmCurso = useRef(false)
  const dialogo = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (!editor) return
    const elemento = dialogo.current
    const origem = document.activeElement
    if (elemento?.showModal) elemento.showModal()
    else elemento?.setAttribute('open', '')
    return () => {
      elemento?.close?.()
      if (origem instanceof HTMLElement && origem.isConnected) origem.focus()
    }
  }, [editor])
  const dias = Array.from({ length: 7 }, (_, indice) => somarDias(primeiroDia, indice))
  const registros = estado.registros.map((item) => ({
    ...item,
    programadaPara:
      formatarParede.format(new Date(item.programadaPara)).replace(' ', 'T') + ':00-03:00',
  }))
  const pessoas = estado.responsaveis.map((item) => ({ ...item, especialidade: 'Inspeções' }))
  function confirmar(item: Agendamento) {
    definirReversao(
      editor?.tipo === 'editar' ? { atual: item, anterior: editor.anterior } : undefined,
    )
    definirErroReversao('')
    definirEditor(null)
    definirAviso(`Programação ${item.frota} confirmada no servidor.`)
    estado.atualizar()
  }
  async function desfazer() {
    if (!reversao || reversaoEmCurso.current) return
    reversaoEmCurso.current = true
    definirRevertendo(true)
    definirErroReversao('')
    try {
      await agendaCentral.desfazerReprogramacao(reversao.atual, reversao.anterior)
      definirReversao(undefined)
      definirAviso('Horário anterior restaurado no servidor.')
      estado.atualizar()
    } catch (falha) {
      definirErroReversao(
        falha instanceof Error ? falha.message : 'Não foi possível desfazer a alteração.',
      )
    } finally {
      reversaoEmCurso.current = false
      definirRevertendo(false)
    }
  }
  return (
    <>
      <section
        ref={telaCheia.raiz}
        id="cronograma-equipe"
        className={`manutencao-secao equipe-disponibilidade${telaCheia.ativa ? ' equipe-tela-cheia' : ''}`}
        aria-labelledby="disponibilidade-titulo"
      >
        <div className="manutencao-agenda">
          <header className="manutencao-agenda-topo">
            <div className="equipe-cabecalho-texto">
              <span className="manutencao-sobrelinha">Programações do servidor</span>
              <h1 id="disponibilidade-titulo">Agenda da equipe</h1>
              <p>Calendário, quadro e agenda pessoal compartilham as mesmas programações.</p>
            </div>
            <div className="equipe-cabecalho-acoes">
              <button
                ref={telaCheia.gatilho}
                type="button"
                className="button secondary"
                onClick={() => void telaCheia.alternar()}
                aria-pressed={telaCheia.ativa}
              >
                {telaCheia.ativa ? 'Sair da tela cheia' : 'Tela cheia'}
              </button>
              <button
                type="button"
                className="button primary"
                onClick={() => definirEditor({ tipo: 'nova', dia: diaSaoPaulo() })}
              >
                Reservar horário
              </button>
            </div>
          </header>
          <div className="equipe-periodo">
            <div
              role="group"
              aria-label="Navegar entre semanas"
              className="manutencao-semana-acoes"
            >
              <button
                type="button"
                aria-label="Semana anterior"
                onClick={() => definirPrimeiroDia(somarDias(primeiroDia, -7))}
              >
                ←
              </button>
              <button type="button" onClick={() => definirPrimeiroDia(segundaFeira(diaSaoPaulo()))}>
                Esta semana
              </button>
              <button
                type="button"
                aria-label="Próxima semana"
                onClick={() => definirPrimeiroDia(somarDias(primeiroDia, 7))}
              >
                →
              </button>
            </div>
            <FiltroPeriodoAgenda
              primeiroDia={primeiroDia}
              aoAlterarPrimeiroDia={(dia) => definirPrimeiroDia(segundaFeira(dia))}
            />
            <button type="button" onClick={estado.atualizar}>
              Atualizar agenda
            </button>
          </div>
          {estado.carregando && <p role="status">Consultando programações centrais…</p>}
          {estado.erro && <p role="alert">{estado.erro}</p>}
          {aviso && <p role="status">{aviso}</p>}
          {reversao && (
            <button type="button" disabled={revertendo} onClick={() => void desfazer()}>
              Desfazer alteração da programação
            </button>
          )}
          {erroReversao && <p role="alert">{erroReversao}</p>}
          {!estado.carregando && !estado.erro && (
            <QuadroEquipe
              dias={dias}
              ordens={[]}
              inspecoes={registros}
              mantenedores={pessoas}
              mover={() => false}
              remover={() => false}
              telaCheia={telaCheia.ativa}
              central={{
                editar: (item, inicio) =>
                  definirEditor({
                    tipo: 'editar',
                    anterior: estado.registros.find((registro) => registro.id === item.id) ?? item,
                    item: inicio ? { ...item, programadaPara: instanteNoFuso(inicio) } : item,
                  }),
                cancelar: (item) => definirEditor({ tipo: 'cancelar', item }),
                novo: (pessoa, dia, horario, duracao) =>
                  definirEditor({ tipo: 'nova', pessoa, dia, horario, duracao }),
              }}
            />
          )}
          {telaCheia.erro && <p role="alert">{telaCheia.erro}</p>}
        </div>
        {editor && (
          <dialog
            ref={dialogo}
            className="equipe-editor"
            aria-label={
              editor.tipo === 'nova'
                ? 'Agendar inspeção'
                : editor.tipo === 'cancelar'
                  ? 'Cancelar programação'
                  : 'Editar agendamento'
            }
            onCancel={(evento) => {
              evento.preventDefault()
              definirEditor(null)
            }}
          >
            {editor.tipo === 'cancelar' ? (
              <CancelamentoProgramacao
                item={editor.item}
                aoConfirmar={confirmar}
                aoFechar={() => definirEditor(null)}
              />
            ) : (
              <FormularioAgendamento
                equipamentos={[]}
                modelos={[]}
                dia={editor.tipo === 'nova' ? editor.dia : primeiroDia}
                edicao={editor.tipo === 'editar' ? editor.item : undefined}
                horarioInicial={editor.tipo === 'nova' ? editor.horario : undefined}
                inspetorInicial={editor.tipo === 'nova' ? editor.pessoa?.id : undefined}
                duracaoInicial={editor.tipo === 'nova' ? editor.duracao : undefined}
                aoSalvar={confirmar}
                aoCancelar={() => definirEditor(null)}
              />
            )}
          </dialog>
        )}
      </section>
      <CardAgenda aoSalvarAgendamento={estado.atualizar} />
    </>
  )
}
