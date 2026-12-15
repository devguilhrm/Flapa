import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { IconeFecharPopup } from '../../../../../../components/feedback/IconePopup'
import '../../../../../../components/feedback/MovimentoCampos.css'
import { SuccessCheck } from '../../../../../../components/feedback/SuccessCheck'
import { Icone, IconeEquipamento } from '../../../../../../components/Icone'
import { consultarEquipamentos } from '../../../application/consultar'
import type { Equipamento } from '../../../domain/dados'
import type { ReferenciasFrota } from '../../../domain/cadastro-central'
import {
  contarFiltros,
  filtrosVazios,
  obterOpcoesFiltros,
  setorNaoInformado,
  validarPeriodoEventos,
  type FiltrosEquipamentos as CriteriosEquipamentos,
} from '../../../domain/filtros'
import { useFechamentoModal } from '../../hooks/useFechamentoModal'
import { camposCaracteristicas, camposIdentificacao, type CampoSelecao } from './camposFiltros'
import './equipamentos-filtros.css'

type GrupoFiltro = 'identificacao' | 'caracteristicas' | 'localizacao' | 'periodo'
export type IconesFiltrosEquipamentos = Partial<Record<GrupoFiltro | 'categoria', ReactNode>>

type Props = {
  equipamentos: Equipamento[]
  busca: string
  filtros: CriteriosEquipamentos
  aoAplicar: (filtros: CriteriosEquipamentos) => void
  aoFechar: () => void
  icones?: IconesFiltrosEquipamentos
  referencias?: ReferenciasFrota
}

export function FiltrosEquipamentos({
  equipamentos,
  busca,
  filtros,
  aoAplicar,
  aoFechar,
  icones = {},
  referencias,
}: Props) {
  const { fechar, classeModal } = useFechamentoModal(aoFechar)
  const [faseAplicacao, definirFaseAplicacao] = useState<'edicao' | 'carregando' | 'sucesso'>(
    'edicao',
  )
  const [erroAplicacao, definirErroAplicacao] = useState('')
  const [erroSelecao, definirErroSelecao] = useState(false)
  const [estadoBotao, definirEstadoBotao] = useState<'normal' | 'erro' | 'retorno'>('normal')
  const [tentativaVazia, definirTentativaVazia] = useState(0)
  const botaoAplicar = useRef<HTMLButtonElement>(null)
  const temporizadoresErro = useRef<ReturnType<typeof setTimeout>[]>([])
  const temporizadores = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(
    () => () => {
      temporizadores.current.forEach(clearTimeout)
      temporizadoresErro.current.forEach(clearTimeout)
    },
    [],
  )
  const dialogo = useRef<HTMLDialogElement>(null)
  const rolagem = useRef<HTMLDivElement>(null)
  const corpo = useRef<HTMLDivElement>(null)
  const [posicao, definirPosicao] = useState(0)
  const [limiteRolagem, definirLimiteRolagem] = useState(0)
  const [alturaControle, definirAlturaControle] = useState(30)
  const [rascunho, definirRascunho] = useState(() => ({ ...filtros }))
  const opcoes = obterOpcoesFiltros(equipamentos)
  const erroPeriodo = validarPeriodoEventos(rascunho.inicio, rascunho.fim)
  const encontrados = consultarEquipamentos(equipamentos, busca, rascunho).length
  const quantidadeFiltros = contarFiltros(rascunho)

  function limparFeedbackSelecao() {
    temporizadoresErro.current.forEach(clearTimeout)
    temporizadoresErro.current = []
    botaoAplicar.current?.classList.remove('is-shaking')
    definirErroSelecao(false)
    definirEstadoBotao('normal')
  }

  useEffect(() => {
    if (quantidadeFiltros > 0) limparFeedbackSelecao()
  }, [quantidadeFiltros])

  useLayoutEffect(() => {
    const botao = botaoAplicar.current
    if (!botao || tentativaVazia === 0) return
    const estilo = getComputedStyle(botao)
    const duracao = (nome: string, padrao: number) => {
      const valor = Number.parseFloat(estilo.getPropertyValue(nome))
      return Number.isFinite(valor) ? valor : padrao
    }
    const movimentoReduzido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const tremor = movimentoReduzido
      ? 0
      : 2 * (duracao('--shake-dur-a', 80) + duracao('--shake-dur-b', 60))
    botao.classList.remove('is-shaking')
    if (!movimentoReduzido) {
      void botao.offsetWidth
      botao.classList.add('is-shaking')
    }
    temporizadoresErro.current.push(setTimeout(() => botao.classList.remove('is-shaking'), tremor))
    // O prazo vermelho começa após o tremor, inclusive sem animationend em movimento reduzido.
    temporizadoresErro.current.push(
      setTimeout(() => {
        definirEstadoBotao('retorno')
        temporizadoresErro.current.push(setTimeout(() => definirEstadoBotao('normal'), 600))
      }, tremor + 2000),
    )
  }, [tentativaVazia])

  useLayoutEffect(() => {
    const elemento = rolagem.current
    const conteudo = corpo.current
    if (!elemento || !conteudo) return
    const medir = () => {
      definirLimiteRolagem(Math.max(0, elemento.scrollHeight - elemento.clientHeight))
      const alturaTrilho = Math.max(0, elemento.clientHeight - 40)
      definirAlturaControle(
        Math.max(
          0,
          Math.min(
            alturaTrilho,
            Math.max(
              56,
              (alturaTrilho * elemento.clientHeight) / Math.max(1, elemento.scrollHeight),
            ),
          ) - 20,
        ),
      )
      definirPosicao(elemento.scrollTop)
    }
    medir()
    const observador = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(medir)
    observador?.observe(elemento)
    observador?.observe(conteudo)
    window.addEventListener('resize', medir)
    return () => {
      observador?.disconnect()
      window.removeEventListener('resize', medir)
    }
  }, [])

  useLayoutEffect(() => {
    const elemento = dialogo.current
    const origem = document.activeElement
    const overflowAnterior = document.body.style.overflow
    elemento?.showModal()
    elemento?.querySelector('select')?.focus()
    document.body.style.overflow = 'hidden'
    return () => {
      elemento?.close()
      document.body.style.overflow = overflowAnterior
      if (origem instanceof HTMLElement && origem.isConnected) origem.focus()
    }
  }, [])

  function selecionar(campo: CampoSelecao, valor: string) {
    definirRascunho((atual) => ({
      ...atual,
      [campo]: valor,
      ...(referencias && (campo === 'fabricante' || campo === 'categoria') ? { modelo: '' } : {}),
    }))
  }

  function moverBarra(evento: PointerEvent<HTMLDivElement>) {
    const elemento = rolagem.current
    if (!elemento) return
    const trilho = evento.currentTarget.getBoundingClientRect()
    const percurso = trilho.height - alturaControle
    if (percurso <= 0) return
    const proporcao = Math.max(
      0,
      Math.min(1, (evento.clientY - trilho.top - alturaControle / 2) / percurso),
    )
    const limite = Math.max(0, elemento.scrollHeight - elemento.clientHeight)
    const valor = Math.round(proporcao * limite)
    elemento.scrollTop = valor
    definirLimiteRolagem(limite)
    definirPosicao(valor)
  }

  function aplicar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (erroPeriodo || faseAplicacao !== 'edicao') return
    limparFeedbackSelecao()
    definirErroAplicacao('')
    if (quantidadeFiltros === 0) {
      definirErroSelecao(true)
      definirEstadoBotao('erro')
      definirTentativaVazia((atual) => atual + 1)
      return
    }
    definirFaseAplicacao('carregando')
    temporizadores.current.push(
      setTimeout(() => {
        try {
          aoAplicar(rascunho)
          definirFaseAplicacao('sucesso')
          temporizadores.current.push(setTimeout(fechar, 600))
        } catch {
          definirErroAplicacao('Não foi possível aplicar os filtros. Tente novamente.')
          definirFaseAplicacao('edicao')
        }
      }, 250),
    )
  }

  function campoSelect({
    campo,
    rotulo,
    todos,
  }: {
    campo: CampoSelecao
    rotulo: string
    todos: string
  }) {
    const referenciasCampo =
      campo === 'fabricante'
        ? referencias?.fabricantes
        : campo === 'categoria'
          ? referencias?.categorias
          : campo === 'modelo'
            ? referencias?.modelos.filter(
                (item) =>
                  (!rascunho.fabricante || item.fabricanteId === rascunho.fabricante) &&
                  (!rascunho.categoria || item.categoriaId === rascunho.categoria),
              )
            : undefined
    return (
      <label key={campo}>
        <span className="equip-filtro-rotulo">
          {campo === 'categoria' && (
            <span
              className="equip-filtro-svg-categoria"
              data-svg-slot="categoria"
              aria-hidden="true"
            >
              {icones.categoria ?? <IconeEquipamento categoria={rascunho.categoria} />}
            </span>
          )}
          {rotulo}
        </span>
        <select
          value={rascunho[campo]}
          onChange={(evento) => selecionar(campo, evento.target.value)}
        >
          <option value="">{todos}</option>
          {referenciasCampo
            ? referenciasCampo.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nome}
                </option>
              ))
            : opcoes[campo].map((valor) => (
                <option key={valor} value={valor}>
                  {valor}
                </option>
              ))}
        </select>
      </label>
    )
  }

  function tituloGrupo(grupo: GrupoFiltro, titulo: string, padrao: ReactNode) {
    return (
      <legend>
        <span className="equip-filtro-svg" data-svg-slot={grupo} aria-hidden="true">
          {icones[grupo] ?? padrao}
        </span>
        <span>{titulo}</span>
      </legend>
    )
  }

  return (
    <dialog
      id="equip-dialogo-filtros"
      ref={dialogo}
      className={`equip-modal equip-modal-filtros ${classeModal}`}
      aria-labelledby="equip-filtros-titulo"
      aria-describedby="equip-filtros-descricao"
      onCancel={(evento) => {
        evento.preventDefault()
        if (faseAplicacao === 'edicao') fechar()
      }}
    >
      <header className="equip-modal-cabecalho">
        <div>
          <p className="equip-sobretitulo">Consulta da frota</p>
          <h2 id="equip-filtros-titulo">Filtros de equipamentos</h2>
          <p id="equip-filtros-descricao">
            Combine os critérios para encontrar o equipamento que procura.
          </p>
        </div>
        <button
          className="equip-botao-icone"
          type="button"
          onClick={fechar}
          disabled={faseAplicacao !== 'edicao'}
          aria-label="Fechar filtros"
        >
          <IconeFecharPopup />
        </button>
      </header>
      <form onSubmit={aplicar} aria-busy={faseAplicacao === 'carregando'}>
        {faseAplicacao !== 'edicao' && (
          <div className="equip-filtros-aplicacao" role="status" aria-live="polite">
            {faseAplicacao === 'carregando' ? (
              <>
                <span className="equip-filtros-spinner" aria-hidden="true" />
                <strong>Aplicando filtros…</strong>
              </>
            ) : (
              <>
                <SuccessCheck tamanho={56} />
                <strong>Filtros aplicados</strong>
              </>
            )}
          </div>
        )}
        {erroAplicacao && (
          <p role="alert" className="equip-erro-formulario">
            {erroAplicacao}
          </p>
        )}

        <div className="equip-filtros-conteudo" inert={faseAplicacao !== 'edicao'}>
          <div
            ref={rolagem}
            className="equip-filtros-rolagem"
            id="equip-filtros-rolagem"
            role="region"
            aria-label="Campos dos filtros"
            tabIndex={0}
            onScroll={(evento) => definirPosicao(evento.currentTarget.scrollTop)}
          >
            <div ref={corpo} className="equip-filtros-corpo">
              <div className="equip-filtros-contexto">
                <Icone nome="equipamentos" tamanho={19} />
                <span>
                  {equipamentos.length} equipamento{equipamentos.length === 1 ? '' : 's'} na frota
                </span>
                <span>
                  {quantidadeFiltros} filtro{quantidadeFiltros === 1 ? '' : 's'} selecionado
                  {quantidadeFiltros === 1 ? '' : 's'}
                </span>
              </div>
              <fieldset className="equip-filtros-grupo">
                {tituloGrupo(
                  'identificacao',
                  'Identificação',
                  <Icone nome="checklist" tamanho={19} />,
                )}
                <div className="equip-filtros-grade">{camposIdentificacao.map(campoSelect)}</div>
              </fieldset>
              <fieldset className="equip-filtros-grupo">
                {tituloGrupo(
                  'caracteristicas',
                  'Características do equipamento',
                  <Icone nome="equipamentos" tamanho={19} />,
                )}
                <div className="equip-filtros-grade">{camposCaracteristicas.map(campoSelect)}</div>
              </fieldset>
              <fieldset className="equip-filtros-grupo">
                {tituloGrupo(
                  'localizacao',
                  'Localização e situação',
                  <Icone nome="campo" tamanho={19} />,
                )}
                <div className="equip-filtros-grade">
                  <label>
                    Setor / frente atual
                    <select
                      value={rascunho.setor}
                      onChange={(evento) => selecionar('setor', evento.target.value)}
                    >
                      <option value="">Todos os setores / frentes</option>
                      {opcoes.setor.map((valor) => (
                        <option key={valor}>{valor}</option>
                      ))}
                      {opcoes.temSemSetor && (
                        <option value={setorNaoInformado}>Sem setor / frente</option>
                      )}
                    </select>
                  </label>
                  <label>
                    Situação cadastral
                    <select
                      value={rascunho.situacao}
                      onChange={(evento) => {
                        const valor = evento.target.value
                        if (valor === 'todos' || valor === 'ativos' || valor === 'inativos')
                          definirRascunho((atual) => ({ ...atual, situacao: valor }))
                      }}
                    >
                      <option value="todos">Todos os cadastros</option>
                      <option value="ativos">Ativos</option>
                      <option value="inativos">Inativos</option>
                    </select>
                  </label>
                </div>
              </fieldset>
              <fieldset className="equip-filtros-grupo">
                {tituloGrupo(
                  'periodo',
                  'Período do calendário',
                  <Icone nome="calendario" tamanho={19} />,
                )}
                <p className="equip-filtros-ajuda">
                  Consulte inclusões, alterações, exclusões e inspeções entre as datas escolhidas.
                  Deixe em branco para navegar pelo calendário.
                </p>
                <div className="equip-filtros-grade">
                  <label>
                    De
                    <input
                      type="date"
                      value={rascunho.inicio}
                      aria-invalid={Boolean(erroPeriodo)}
                      aria-describedby={erroPeriodo ? 'equip-filtros-erro' : undefined}
                      onChange={(evento) =>
                        definirRascunho((atual) => ({ ...atual, inicio: evento.target.value }))
                      }
                    />
                  </label>
                  <label>
                    Até
                    <input
                      type="date"
                      value={rascunho.fim}
                      aria-invalid={Boolean(erroPeriodo)}
                      aria-describedby={erroPeriodo ? 'equip-filtros-erro' : undefined}
                      onChange={(evento) =>
                        definirRascunho((atual) => ({ ...atual, fim: evento.target.value }))
                      }
                    />
                  </label>
                </div>
                {erroPeriodo && (
                  <p id="equip-filtros-erro" className="equip-erro-formulario" role="alert">
                    {erroPeriodo}
                  </p>
                )}
                <p className="equip-filtros-aviso">
                  <Icone nome="info" tamanho={16} />O período se aplica aos eventos do calendário. A
                  lista da frota mantém os filtros de identificação e situação.
                </p>
              </fieldset>
            </div>
          </div>
          <div className="equip-filtros-barra-externa">
            <div
              role="scrollbar"
              tabIndex={limiteRolagem === 0 ? -1 : 0}
              aria-valuemin={0}
              aria-valuemax={limiteRolagem}
              aria-valuenow={Math.min(posicao, limiteRolagem)}
              aria-disabled={limiteRolagem === 0}
              aria-label="Rolar campos dos filtros"
              aria-controls="equip-filtros-rolagem"
              aria-orientation="vertical"
              aria-valuetext={`${limiteRolagem ? Math.round((posicao / limiteRolagem) * 100) : 0}%`}
              onPointerDown={(evento) => {
                if (!evento.isPrimary || evento.button !== 0) return
                evento.preventDefault()
                evento.currentTarget.focus({ preventScroll: true })
                evento.currentTarget.setPointerCapture(evento.pointerId)
                moverBarra(evento)
              }}
              onPointerMove={(evento) => {
                if (!evento.currentTarget.hasPointerCapture(evento.pointerId)) return
                evento.preventDefault()
                moverBarra(evento)
              }}
              onPointerUp={(evento) => {
                if (evento.currentTarget.hasPointerCapture(evento.pointerId))
                  evento.currentTarget.releasePointerCapture(evento.pointerId)
              }}
              onKeyDown={(evento) => {
                const passos: Record<string, number> = {
                  ArrowDown: 40,
                  ArrowUp: -40,
                  PageDown: rolagem.current?.clientHeight ?? 0,
                  PageUp: -(rolagem.current?.clientHeight ?? 0),
                  Home: -limiteRolagem,
                  End: limiteRolagem,
                }
                if (!(evento.key in passos)) return
                evento.preventDefault()
                const valor = Math.max(0, Math.min(limiteRolagem, posicao + passos[evento.key]))
                if (rolagem.current) rolagem.current.scrollTop = valor
                definirPosicao(valor)
              }}
            >
              <span className="equip-filtros-trilho" aria-hidden="true" />
              <span
                className="equip-filtros-controle"
                aria-hidden="true"
                style={{
                  height: alturaControle,
                  top: `calc(${limiteRolagem ? Math.max(0, Math.min(1, posicao / limiteRolagem)) * 100 : 0}% - ${limiteRolagem ? Math.max(0, Math.min(1, posicao / limiteRolagem)) * alturaControle : 0}px)`,
                }}
              />
            </div>
          </div>
        </div>
        <footer className="equip-filtros-rodape" inert={faseAplicacao !== 'edicao'}>
          <div className="equip-filtros-previsao" role="status">
            <strong>
              {erroPeriodo
                ? 'Revise o período'
                : `${encontrados} equipamento${encontrados === 1 ? '' : 's'} encontrado${encontrados === 1 ? '' : 's'}`}
            </strong>
            <span>
              {busca
                ? 'Considerando também a busca da lista.'
                : 'Os critérios só mudam a lista ao aplicar.'}
            </span>
          </div>
          <div className="equip-filtros-acoes">
            <button
              type="button"
              className="equip-link"
              onClick={() => definirRascunho({ ...filtrosVazios })}
            >
              Limpar filtros
            </button>
            <button
              type="button"
              className="equip-botao equip-botao-secundario"
              onClick={fechar}
              disabled={faseAplicacao !== 'edicao'}
            >
              Cancelar
            </button>
            <div className="equip-filtros-aplicar">
              <button
                ref={botaoAplicar}
                type="submit"
                className={`equip-botao equip-botao-primario equip-filtros-aplicar-botao t-input${estadoBotao === 'erro' ? ' is-error' : ''}`}
                aria-describedby={erroSelecao ? 'equip-filtros-erro-selecao' : undefined}
                disabled={Boolean(erroPeriodo)}
              >
                Aplicar filtros{' '}
                {estadoBotao === 'retorno' ? (
                  <SuccessCheck tamanho={17} />
                ) : (
                  <Icone nome="seta" tamanho={17} />
                )}
              </button>
              {erroSelecao && (
                <p
                  id="equip-filtros-erro-selecao"
                  className="equip-filtros-erro-selecao"
                  role="alert"
                >
                  Selecione pelo menos um filtro para aplicar.
                </p>
              )}
            </div>
          </div>
        </footer>
      </form>
    </dialog>
  )
}
