import { Link } from 'react-router-dom'
import { useCatalogoChecklist } from '../hooks/useCatalogoChecklist'
import type {
  GrupoPublicacao,
  PerguntaPublicacao,
  PublicacaoChecklist,
} from '../../domain/catalogo'
import '../styles/CatalogoChecklist.css'

export function CatalogoChecklistPagina() {
  const tela = useCatalogoChecklist()
  const form = tela.formulario
  function descrever(definicao: PublicacaoChecklist) {
    return [
      `Nome: ${definicao.name || 'Sem nome'}`,
      `Categoria: ${tela.categorias.find((item) => item.id === definicao.categoryId)?.nome || 'Não selecionada'}`,
      ...definicao.groups.flatMap((grupo) => [
        `Grupo: ${grupo.title || 'Sem título'}`,
        ...grupo.items.map(
          (item) =>
            `${item.code || 'Sem código'} — ${item.description || 'Sem descrição'}; ${item.required ? 'obrigatória' : 'opcional'}; ${item.allowsNotApplicable ? 'aceita NA' : 'não aceita NA'}; ${item.observationRequired ? 'observação em NC' : 'observação opcional'}; ${item.evidenceRequired ? 'foto em NC' : 'foto opcional'}${item.instruction ? `\nInstrução: ${item.instruction}` : ''}`,
        ),
      ]),
    ].join('\n')
  }
  function grupo(indice: number, alterar: (value: GrupoPublicacao) => GrupoPublicacao) {
    tela.editar((atual) => ({
      ...atual,
      groups: atual.groups.map((value, i) => (i === indice ? alterar(value) : value)),
    }))
  }
  function pergunta(indice: number, item: number, campo: Partial<PerguntaPublicacao>) {
    grupo(indice, (atual) => ({
      ...atual,
      items: atual.items.map((value, i) => (i === item ? { ...value, ...campo } : value)),
    }))
  }
  return (
    <main className="catalogo-checklist pagina-operacional">
      <header className="catalogo-cabecalho">
        <div>
          <p>OPERAÇÃO / DEFINIÇÕES</p>
          <h1>Catálogo de checklists</h1>
          <p>Consulte perguntas e regras publicadas ou prepare uma nova versão.</p>
        </div>
        <button
          type="button"
          className="button primary"
          disabled={Boolean(form)}
          onClick={() => tela.abrir()}
        >
          Novo checklist
        </button>
      </header>
      <Link to="/checklist">Abrir execução em rascunho</Link>
      {tela.aviso && <p role="status">{tela.aviso}</p>}
      {tela.erro && <p role="alert">{tela.erro}</p>}
      {form && (
        <form
          aria-label="Publicação de checklist"
          className="panel catalogo-formulario"
          onSubmit={(event) => {
            event.preventDefault()
            void tela.publicar()
          }}
        >
          <h2>Publicar checklist</h2>
          <p>
            Uma publicação cria uma versão imutável. Execuções anteriores conservam suas perguntas.
          </p>
          {tela.congelado && (
            <p>Envio iniciado. O conteúdo está preservado para reenviar o mesmo comando.</p>
          )}
          {tela.conflitoRascunho && (
            <section aria-label="Resolver conflito do rascunho">
              <p>A edição local está preservada. Compare antes de escolher qual conteúdo usar.</p>
              <button
                type="button"
                disabled={tela.enviando}
                onClick={() => void tela.compararRascunho()}
              >
                Comparar com rascunho central
              </button>
              {tela.comparacao && (
                <>
                  <label>
                    Definição local preservada
                    <textarea readOnly value={descrever(form)} rows={8} />
                  </label>
                  <label>
                    Definição central
                    <textarea readOnly value={descrever(tela.comparacao.definition)} rows={8} />
                  </label>
                  <button type="button" onClick={() => tela.resolverRascunho(false)}>
                    Conservar edição local
                  </button>
                  <button type="button" onClick={() => tela.resolverRascunho(true)}>
                    Usar conteúdo central
                  </button>
                </>
              )}
            </section>
          )}
          <fieldset disabled={tela.congelado || tela.enviando}>
            <legend>Identificação do checklist</legend>
            <label>
              Nome do checklist
              <input
                disabled={tela.modeloFixo}
                required
                maxLength={120}
                value={form.name}
                onChange={(event) =>
                  tela.editar((atual) => ({ ...atual, name: event.target.value }))
                }
              />
            </label>
            <label>
              Categoria do checklist
              <select
                disabled={tela.modeloFixo}
                aria-label="Categoria do checklist"
                required
                value={form.categoryId}
                onChange={(event) =>
                  tela.editar((atual) => ({ ...atual, categoryId: event.target.value }))
                }
              >
                <option value="">Selecione</option>
                {tela.categorias.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nome}
                  </option>
                ))}
              </select>
            </label>
            <p>Esta versão exige observação em toda resposta NC.</p>
            {form.groups.map((value, index) => (
              <section className="catalogo-grupo" key={value.id}>
                <label>
                  Título do grupo {index + 1}
                  <input
                    required
                    maxLength={120}
                    value={value.title}
                    onChange={(event) =>
                      grupo(index, (atual) => ({ ...atual, title: event.target.value }))
                    }
                  />
                </label>
                {value.items.map((item, itemIndex) => (
                  <fieldset key={item.id} className="catalogo-pergunta">
                    <legend>
                      Pergunta {itemIndex + 1} do grupo {index + 1}
                    </legend>
                    <label>
                      Código da pergunta {itemIndex + 1} do grupo {index + 1}
                      <input
                        required
                        maxLength={40}
                        value={item.code}
                        onChange={(event) =>
                          pergunta(index, itemIndex, { code: event.target.value })
                        }
                      />
                    </label>
                    <label>
                      Descrição da pergunta {itemIndex + 1} do grupo {index + 1}
                      <input
                        required
                        maxLength={120}
                        value={item.description}
                        onChange={(event) =>
                          pergunta(index, itemIndex, { description: event.target.value })
                        }
                      />
                    </label>
                    <label>
                      Instrução da pergunta {itemIndex + 1} do grupo {index + 1}
                      <textarea
                        rows={2}
                        maxLength={4000}
                        value={item.instruction ?? ''}
                        onChange={(event) =>
                          pergunta(index, itemIndex, { instruction: event.target.value })
                        }
                      />
                    </label>
                    {(
                      [
                        ['required', 'Resposta obrigatória'],
                        ['allowsNotApplicable', 'Permitir não aplicável'],
                        ['evidenceRequired', 'Exigir foto em NC'],
                      ] as const
                    ).map(([campo, rotulo]) => (
                      <label className="catalogo-checkbox" key={campo}>
                        <input
                          type="checkbox"
                          checked={item[campo]}
                          onChange={(event) =>
                            pergunta(index, itemIndex, { [campo]: event.target.checked })
                          }
                        />
                        {rotulo} — pergunta {itemIndex + 1}, grupo {index + 1}
                      </label>
                    ))}
                    <button
                      type="button"
                      disabled={value.items.length === 1}
                      onClick={() =>
                        grupo(index, (atual) => ({
                          ...atual,
                          items: atual.items.filter((_, i) => i !== itemIndex),
                        }))
                      }
                    >
                      Remover pergunta {itemIndex + 1} do grupo {index + 1}
                    </button>
                  </fieldset>
                ))}
                <button type="button" onClick={() => tela.adicionarPergunta(index)}>
                  Adicionar pergunta ao grupo {index + 1}
                </button>
                <button
                  type="button"
                  disabled={form.groups.length === 1}
                  onClick={() =>
                    tela.editar((atual) => ({
                      ...atual,
                      groups: atual.groups.filter((_, i) => i !== index),
                    }))
                  }
                >
                  Remover grupo {index + 1}
                </button>
              </section>
            ))}
            <button type="button" onClick={tela.adicionarGrupo}>
              Adicionar grupo
            </button>
          </fieldset>
          <div className="catalogo-acoes">
            {tela.publicacaoRejeitada && (
              <button type="button" disabled={tela.enviando} onClick={tela.corrigirPublicacao}>
                Corrigir publicação rejeitada
              </button>
            )}
            {!tela.publicacaoIniciada && (
              <button
                type="button"
                disabled={tela.enviando || tela.conflitoRascunho}
                onClick={() => void tela.salvarRascunho()}
              >
                {tela.rascunhoPendente ? 'Reenviar rascunho' : 'Salvar rascunho de definição'}
              </button>
            )}
            <button
              className="button primary"
              disabled={tela.enviando || tela.rascunhoPendente}
              type="submit"
            >
              {tela.enviando
                ? 'Publicando...'
                : tela.publicacaoIniciada
                  ? 'Reenviar publicação'
                  : 'Publicar versão'}
            </button>
            {!tela.congelado && (
              <button type="button" onClick={tela.fechar}>
                Cancelar publicação
              </button>
            )}
          </div>
        </form>
      )}
      <section className="panel" aria-label="Rascunhos de definição">
        <h2>Rascunhos do autor</h2>
        {!tela.rascunhos.length && <p>Nenhum rascunho de definição salvo.</p>}
        <ul>
          {tela.rascunhos.map((salvo) => (
            <li key={salvo.id}>
              {salvo.definition.name || 'Sem nome'} · versão de edição {salvo.version}{' '}
              <button type="button" disabled={Boolean(form)} onClick={() => tela.retomar(salvo)}>
                Retomar {salvo.definition.name || 'rascunho sem nome'}
              </button>
            </li>
          ))}
        </ul>
      </section>
      <form
        className="panel catalogo-filtros"
        aria-label="Filtros do catálogo"
        onSubmit={(event) => {
          event.preventDefault()
          tela.aplicar()
        }}
      >
        <label>
          Buscar checklist
          <input
            maxLength={255}
            value={tela.busca}
            onChange={(event) => tela.definirBusca(event.target.value)}
          />
        </label>
        <label>
          Filtrar categoria
          <select
            value={tela.categoria}
            onChange={(event) => tela.definirCategoria(event.target.value)}
          >
            <option value="">Todas</option>
            {tela.categorias.map((item) => (
              <option value={item.id} key={item.id}>
                {item.nome}
              </option>
            ))}
          </select>
        </label>
        <button type="submit">Aplicar filtros</button>
      </form>
      {tela.carregando ? (
        <p role="status">Carregando catálogo...</p>
      ) : tela.erroConsulta ? (
        <div role="alert">
          {tela.erroConsulta}
          <button type="button" onClick={tela.recarregar}>
            Tentar novamente
          </button>
        </div>
      ) : (
        <section aria-label="Versões publicadas" className="panel">
          <h2>Versões publicadas</h2>
          <p>
            {tela.pagina.total}{' '}
            {tela.pagina.total === 1 ? 'checklist encontrado' : 'checklists encontrados'}
          </p>
          {!tela.pagina.itens.length && <p>Nenhum checklist publicado neste filtro.</p>}
          <ul>
            {tela.pagina.itens.map((item) => (
              <li key={item.id}>
                <strong>{item.name}</strong> · {item.categoryName} · versão {item.number}{' '}
                <button type="button" onClick={() => void tela.consultar(item.id)}>
                  Consultar {item.name}, versão {item.number}
                </button>
              </li>
            ))}
          </ul>
          <nav aria-label="Paginação do catálogo">
            <button
              type="button"
              disabled={tela.offset === 0}
              onClick={() => tela.paginar(Math.max(0, tela.offset - 20))}
            >
              Anterior
            </button>
            <button
              type="button"
              disabled={!tela.pagina.temProxima}
              onClick={() => tela.paginar(tela.offset + 20)}
            >
              Próxima
            </button>
          </nav>
        </section>
      )}
      {tela.detalhe && (
        <section className="panel" aria-label="Conteúdo da versão">
          <h2>
            {tela.detalhe.name} — versão {tela.detalhe.number}
          </h2>
          <p>
            {tela.detalhe.categoryName} ·{' '}
            {tela.detalhe.status === 'ARCHIVED' ? 'Arquivada' : 'Publicada'}
          </p>
          <p>
            {tela.detalhe.publishedAt
              ? `Publicada em ${new Date(tela.detalhe.publishedAt).toLocaleString('pt-BR', { timeZone: 'America/Recife' })}`
              : 'Data e autoria não registradas na versão histórica.'}
          </p>
          {tela.detalhe.groups.map((value) => (
            <section key={value.id}>
              <h3>{value.title}</h3>
              <ul>
                {value.items.map((item) => (
                  <li key={item.id}>
                    {item.code} — {item.description}
                    {item.instruction && <p>{item.instruction}</p>}
                    <p>
                      {item.required ? 'Resposta obrigatória' : 'Resposta opcional'};{' '}
                      {item.allowsNotApplicable ? 'aceita NA justificado' : 'NA não permitido'};{' '}
                      {item.observationRequired ? 'observação em NC' : 'observação opcional em NC'};{' '}
                      {item.evidenceRequired ? 'foto em NC obrigatória' : 'foto opcional'}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <button type="button" disabled={Boolean(form)} onClick={() => tela.abrir(tela.detalhe!)}>
            Preparar próxima versão
          </button>
        </section>
      )}
    </main>
  )
}
