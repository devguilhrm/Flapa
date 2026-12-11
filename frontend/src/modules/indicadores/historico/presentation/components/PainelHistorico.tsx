import { animate, stagger } from 'animejs'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { historicoOperacional } from '../../../../../app/composicao/historico'
import { IconeEquipamento } from '../../../../../components/Icone'
import { useAnimacaoGrafico } from '../../../../../components/hooks/useAnimacaoGrafico'
import { Recolhivel } from '../../../../../components/layout/Recolhivel'
import { SecaoDados } from '../../../../../components/layout/SecaoDados'
import type { Evento } from '../../domain/dados'
import { carregarExemplosHistorico } from '../../infrastructure/dados-exemplo'
import '../styles/PainelHistorico.css'

const formatoDia = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'UTC' })
const exibirDia = (dia: string) => formatoDia.format(new Date(`${dia}T12:00:00Z`))
const itensPorPagina = 4

export function PainelHistorico({
  inicio,
  fim,
  frente,
}: {
  inicio: string
  fim: string
  frente: string
}) {
  const [equipamentoId, definirEquipamento] = useState('')
  const [categoria, definirCategoria] = useState('')
  const [tipo, definirTipo] = useState('')
  try {
    const exemplos = carregarExemplosHistorico()
    const eventos = [...historicoOperacional.listar(), ...exemplos]
    const resumo = historicoOperacional.consultar(
      { inicio, fim, frente, equipamentoId, categoria, tipo },
      exemplos,
    )
    const equipamentos = [...new Map(eventos.map((e) => [e.equipamentoId, e])).values()].sort(
      (a, b) => a.frota.localeCompare(b.frota, 'pt-BR', { numeric: true }),
    )
    const porNome = (a: string, b: string) => a.localeCompare(b, 'pt-BR')
    const categorias = [...new Set(eventos.map((e) => e.categoria))].sort(porNome)
    const tipos = [...new Set(eventos.flatMap((e) => (e.tipo ? [e.tipo] : [])))].sort(porNome)
    const temFiltros = !!(equipamentoId || categoria || tipo)
    return (
      <section className="historico-painel" aria-label="Histórico da frota">
        <header className="panel historico-cabecalho">
          <div className="historico-cabecalho-topo">
            <h2>Histórico da frota</h2>
            <p className="historico-recorte">
              <time dateTime={inicio}>{exibirDia(inicio)}</time> a{' '}
              <time dateTime={fim}>{exibirDia(fim)}</time> · {frente || 'Todas as frentes'}
            </p>
          </div>
          <div
            className="historico-filtros"
            role="group"
            aria-label="Filtros do histórico da frota"
          >
            <label>
              Equipamento
              <select value={equipamentoId} onChange={(e) => definirEquipamento(e.target.value)}>
                <option value="">Todos os equipamentos</option>
                {equipamentos.map((e) => (
                  <option value={e.equipamentoId} key={e.equipamentoId}>
                    {e.frota}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Categoria
              <select value={categoria} onChange={(e) => definirCategoria(e.target.value)}>
                <option value="">Todas as categorias</option>
                {categorias.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              Tipo de não conformidade
              <select value={tipo} onChange={(e) => definirTipo(e.target.value)}>
                <option value="">Todos os tipos</option>
                {tipos.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="button secondary"
              disabled={!temFiltros}
              onClick={() => {
                definirEquipamento('')
                definirCategoria('')
                definirTipo('')
              }}
            >
              Limpar filtros
            </button>
          </div>
          <p className="historico-nota">
            Histórico salvo neste dispositivo. A base inclui {exemplos.length} exemplos
            identificados nos registros.
          </p>
          {tipo && (
            <p className="historico-nota">
              O tipo de não conformidade filtra pendências e correções. A inatividade segue os
              filtros de frota e categoria.
            </p>
          )}
        </header>
        <div className="historico-grade">
          <GraficoHistorico
            titulo="Equipamentos com não conformidade"
            descricao="Frotas distintas com pendências no período. Uma frota pode aparecer em mais de um tipo de falha."
            itens={resumo.pendentes}
            agruparPor="tipo"
            tom="pendencia"
            unidade="equipamentos"
          />
          <GraficoHistorico
            titulo="Equipamentos inativos"
            descricao="Frotas com cadastro inativo no período, agrupadas por categoria."
            itens={resumo.inativos}
            agruparPor="categoria"
            tom="inatividade"
            unidade="equipamentos"
          />
          <GraficoHistorico
            titulo="Não conformidades sanadas"
            descricao="Ocorrências com correção registrada no período, incluindo as reabertas depois."
            itens={resumo.sanadas}
            agruparPor="tipo"
            tom="correcao"
            unidade="correções"
          />
        </div>
      </section>
    )
  } catch (erro) {
    return (
      <p role="alert">
        {erro instanceof Error ? erro.message : 'Não foi possível consultar o histórico.'}
      </p>
    )
  }
}

function GraficoHistorico({
  titulo,
  descricao,
  itens,
  agruparPor,
  tom,
  unidade,
}: {
  titulo: string
  descricao: string
  itens: Evento[]
  agruparPor: 'tipo' | 'categoria'
  tom: 'pendencia' | 'inatividade' | 'correcao'
  unidade: 'equipamentos' | 'correções'
}) {
  const raiz = useRef<HTMLDivElement>(null)
  const [selecionado, definirSelecionado] = useState('')
  const [pagina, definirPagina] = useState(0)
  const grupos = [...new Set(itens.map((e) => e[agruparPor]))]
    .map((nome) => {
      const registros = itens.filter((e) => e[agruparPor] === nome)
      const valor = new Set(
        registros.map((e) => (unidade === 'equipamentos' ? e.equipamentoId : e.id)),
      ).size
      return { nome, valor }
    })
    .sort((a, b) => b.valor - a.valor || a.nome.localeCompare(b.nome, 'pt-BR'))
  const maior = Math.max(1, ...grupos.map((g) => g.valor))
  const assinatura = JSON.stringify(grupos)
  useAnimacaoGrafico(raiz, assinatura, (finalizar) => {
    if (!grupos.length) {
      finalizar()
      return
    }
    const intervalo = Math.min(40, 240 / Math.max(1, grupos.length - 1))
    animate('.historico-trilho i', {
      scaleX: [0, 1],
      duration: 450,
      delay: stagger(intervalo),
      ease: 'out(3)',
      onComplete: finalizar,
    })
  })
  const selecaoValida = grupos.some((g) => g.nome === selecionado) ? selecionado : ''
  const visiveis = itens.filter((e) => !selecaoValida || e[agruparPor] === selecaoValida)
  const total = new Set(itens.map((e) => (unidade === 'equipamentos' ? e.equipamentoId : e.id)))
    .size
  const paginas = Math.max(1, Math.ceil(visiveis.length / itensPorPagina))
  const paginaAtual = Math.min(pagina, paginas - 1)
  return (
    <SecaoDados titulo={titulo} descricao={descricao}>
      <div className="historico-grafico" data-tom={tom}>
        <p className="historico-total">
          <strong>{total}</strong>{' '}
          {total === 1 ? (unidade === 'equipamentos' ? 'equipamento' : 'correção') : unidade}
        </p>
        <div
          ref={raiz}
          className="historico-series"
          role="group"
          aria-label={`${titulo}, distribuição em ordem decrescente`}
        >
          {grupos.map((g) => (
            <button
              type="button"
              className="historico-barra"
              key={g.nome}
              aria-pressed={selecaoValida === g.nome}
              onClick={() => {
                definirSelecionado(selecaoValida === g.nome ? '' : g.nome)
                definirPagina(0)
              }}
            >
              <span>{g.nome}</span>
              <strong>{g.valor}</strong>
              <span className="historico-trilho" aria-hidden="true">
                <i style={{ width: `${(g.valor / maior) * 100}%` }} />
              </span>
            </button>
          ))}
          {!itens.length && (
            <p className="historico-nota historico-vazio">
              Nenhum registro conhecido neste intervalo e filtros.
            </p>
          )}
        </div>
        {itens.length > 0 && (
          <Recolhivel
            nome={`Consultar registros de ${titulo}`}
            titulo={
              <span className="historico-consulta-titulo">
                <span>Consultar registros</span>
                <strong>{visiveis.length}</strong>
              </span>
            }
          >
            {selecaoValida && <p className="historico-nota">Seleção: {selecaoValida}</p>}
            <ul className="historico-registros">
              {visiveis
                .slice(paginaAtual * itensPorPagina, (paginaAtual + 1) * itensPorPagina)
                .map((e) => (
                  <RegistroHistorico key={`${e.id}-${e.quando}`} evento={e} />
                ))}
            </ul>
            {visiveis.length > itensPorPagina && (
              <nav className="historico-paginacao" aria-label={`Paginação de ${titulo}`}>
                <button
                  type="button"
                  disabled={paginaAtual === 0}
                  onClick={() => definirPagina(paginaAtual - 1)}
                >
                  Anterior
                </button>
                <span aria-live="polite">
                  {paginaAtual + 1} de {paginas}
                </span>
                <button
                  type="button"
                  disabled={paginaAtual >= paginas - 1}
                  onClick={() => definirPagina(paginaAtual + 1)}
                >
                  Próxima
                </button>
              </nav>
            )}
          </Recolhivel>
        )}
      </div>
    </SecaoDados>
  )
}

function RegistroHistorico({ evento: e }: { evento: Evento }) {
  return (
    <li className="historico-registro">
      <Recolhivel
        nome={`Detalhar ${e.frota}, ${e.descricao}`}
        classe="historico-item"
        titulo={
          <span className="historico-registro-cabecalho">
            <IconeEquipamento categoria={e.categoria} />
            <span>
              <strong>{e.frota}</strong>
              <span>{e.descricao}</span>
              <small>{e.inspetor ?? 'Relator não informado'}</small>
            </span>
          </span>
        }
      >
        <div className="historico-registro-detalhes">
          <p className="historico-modelo">
            {e.equipamento ?? e.categoria}
            {e.exemplo ? ' · Exemplo' : ''}
          </p>
          <dl>
            <div>
              <dt>Inspetor relator</dt>
              <dd>{e.inspetor ?? 'Não informado'}</dd>
            </div>
            <div>
              <dt>Responsável</dt>
              <dd>{e.responsavel ?? 'Não informado'}</dd>
            </div>
            <div>
              <dt>Inspeção de origem</dt>
              <dd>{e.inspecaoCodigo ?? 'Não informada'}</dd>
            </div>
            <div>
              <dt>Frente</dt>
              <dd>{e.frente}</dd>
            </div>
            <div>
              <dt>Criticidade</dt>
              <dd>{e.criticidade ?? 'Não informada'}</dd>
            </div>
            {e.tipo && (
              <div>
                <dt>Tipo de falha</dt>
                <dd>{e.tipo}</dd>
              </div>
            )}
            {e.prazo && (
              <div>
                <dt>Prazo</dt>
                <dd>{e.prazo}</dd>
              </div>
            )}
            <div>
              <dt>Situação registrada</dt>
              <dd>
                {(
                  {
                    RESOLVIDA: 'Sanada',
                    EM_TRATAMENTO: 'Em tratamento',
                    ATRIBUIDA: 'Atribuída',
                    AGUARDANDO_VERIFICACAO: 'Aguardando verificação',
                    INATIVO: 'Cadastro inativo',
                    NOVA: 'Nova',
                  } as Record<string, string>
                )[e.situacao] ?? e.situacao}
              </dd>
            </div>
          </dl>
          {e.acaoCorretiva && (
            <div className="historico-acao">
              <strong>Ação corretiva</strong>
              <p>{e.acaoCorretiva}</p>
            </div>
          )}
          <small>
            {e.inicial ? 'Observado' : 'Registrado'} em{' '}
            {new Date(e.quando).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}
          </small>
          {!e.exemplo && (
            <Link to={e.destino}>
              {e.entidade === 'nc' ? 'Consultar ocorrência' : 'Consultar equipamento'}
            </Link>
          )}
        </div>
      </Recolhivel>
    </li>
  )
}
