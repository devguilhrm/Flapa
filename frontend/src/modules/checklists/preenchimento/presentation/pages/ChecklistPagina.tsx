import { useRef, useState } from 'react'
import { EsqueletoCards } from '../../../../../components/feedback/EsqueletoCards'
import { Icone } from '../../../../../components/Icone'
import { consultarPendencias } from '../../domain/pendencias'
import { AreaRespostas } from '../components/AreaRespostas'
import { ContextoInspecao } from '../components/ContextoInspecao'
import { NavegacaoGrupos } from '../components/NavegacaoGrupos'
import { PainelRespostas, type ControlePainelRespostas } from '../components/PainelRespostas'
import { useChecklist } from '../hooks/useChecklist'
import '../styles/checklist.css'
import '../styles/checklist-formulario.css'
import '../styles/checklist-movimento.css'

export function PaginaChecklist() {
  const tela = useChecklist()
  const painel = useRef<ControlePainelRespostas>(null)
  const [selecao, definirSelecao] = useState({ grupoId: '', indiceItem: 0, direcao: 1 as -1 | 1 })
  const { modelo, respostas, salvando } = tela
  if (!modelo)
    return (
      <main className="check-work">
        <header>
          <p className="check-eyebrow">OPERAÇÃO / INSPEÇÕES</p>
          <h1>
            <Icone nome="checklist" tamanho={28} /> Checklist
          </h1>
        </header>
        {tela.carregandoApi ? (
          <EsqueletoCards formato="lista" rotulo="Carregando checklist" />
        ) : (
          <p role="alert">{tela.erroApi || 'Nenhum modelo disponível para preenchimento.'}</p>
        )}
      </main>
    )
  const grupos = modelo.grupos
  const pendencias = consultarPendencias(grupos, respostas, tela.modoDemo)
  const totalPendencias = Object.values(pendencias).reduce(
    (total, mensagens) => total + mensagens.length,
    0,
  )
  const grupo = modelo.grupos.find((item) => item.id === selecao.grupoId) ?? modelo.grupos[0]
  const indiceGrupo = modelo.grupos.findIndex((item) => item.id === grupo?.id)
  const indiceItem = Math.min(selecao.indiceItem, Math.max(0, (grupo?.itens.length ?? 1) - 1))
  const item = grupo?.itens[indiceItem]
  const podeVoltar = indiceItem > 0 || indiceGrupo > 0
  const podeAvancar =
    indiceItem < (grupo?.itens.length ?? 0) - 1 || indiceGrupo < modelo.grupos.length - 1
  const editavel =
    !salvando &&
    (tela.modoDemo ||
      Boolean(tela.dadosApi?.revisao.podeEditar && tela.dadosApi.revisao.status === 'RASCUNHO'))
  function mudarGrupo(id: string) {
    const indiceDestino = grupos.findIndex((item) => item.id === id)
    if (id === grupo?.id || indiceDestino < 0) return
    const direcao = indiceDestino < indiceGrupo ? -1 : 1
    const concluir = () => definirSelecao({ grupoId: id, indiceItem: 0, direcao })
    if (painel.current) painel.current.trocar(direcao, concluir)
    else concluir()
  }
  function mudarPergunta(direcao: -1 | 1) {
    if (!grupo) return
    const proximoItem = indiceItem + direcao
    if (proximoItem >= 0 && proximoItem < grupo.itens.length) {
      definirSelecao({ grupoId: grupo.id, indiceItem: proximoItem, direcao })
      return
    }
    const destino = grupos[indiceGrupo + direcao]
    if (destino)
      definirSelecao({
        grupoId: destino.id,
        indiceItem: direcao === 1 ? 0 : Math.max(0, destino.itens.length - 1),
        direcao,
      })
  }

  return (
    <main className="check-work">
      <header className="check-heading">
        <div>
          <p className="check-eyebrow">OPERAÇÃO / INSPEÇÕES</p>
          <h1>
            <Icone nome="checklist" tamanho={28} /> Checklist
          </h1>
          <p>Confira cada item. Registre o que precisa de atenção.</p>
        </div>
        <span className="check-source">
          <Icone nome="campo" tamanho={14} />
          {tela.modoDemo ? 'Rascunho neste dispositivo' : 'Inspeção na plataforma'}
        </span>
      </header>
      <div className="check-workspace">
        <ContextoInspecao
          modelo={modelo}
          equipamentos={tela.equipamentos}
          equipamentoId={tela.equipamentoId}
          equipamentoApi={tela.dadosApi?.inspecao.equipamento}
          demonstrativo={tela.modoDemo}
          salvando={salvando}
          respondidos={tela.respondidos}
          totalItens={tela.itens.length}
          progresso={tela.progresso}
          totalPendencias={totalPendencias}
          aoSelecionarEquipamento={tela.definirEquipamentoId}
        />
        {tela.erroSalvamento && <p role="alert">{tela.erroSalvamento}</p>}
        <div className="check-layout">
          <NavegacaoGrupos
            grupos={modelo.grupos}
            grupoAtual={grupo?.id}
            selecionarGrupo={mudarGrupo}
          />
          <section className="check-sheet" aria-label="Preenchimento">
            <PainelRespostas
              controle={painel}
              id={`${tela.equipamentoId}:${grupo?.id ?? 'sem-grupo'}:${item?.id ?? 'sem-item'}`}
              direcao={selecao.direcao}
              podeVoltar={podeVoltar}
              podeAvancar={podeAvancar}
              navegar={mudarPergunta}
            >
              <header className="check-sheet-heading">
                <div>
                  <p className="check-eyebrow check-response-label">
                    RESPONDER · GRUPO {indiceGrupo + 1} DE {modelo.grupos.length}
                  </p>
                  <h2>
                    <Icone nome="checklist" tamanho={23} />
                    {grupo?.titulo ?? 'Sem grupos'}
                  </h2>
                </div>
              </header>
              {!tela.modoDemo && !tela.dadosApi?.revisao.podeEditar && (
                <p className="check-empty" role="status">
                  Esta revisão está disponível somente para consulta.
                </p>
              )}
              {grupo && item && (
                <AreaRespostas
                  key={`${tela.equipamentoId}:${grupo.id}`}
                  itens={[item]}
                  respostas={respostas}
                  pendencias={pendencias}
                  editavel={editavel}
                  demonstrativo={tela.modoDemo}
                  atualizar={tela.atualizar}
                  anexar={tela.anexar}
                />
              )}
            </PainelRespostas>
            {grupo && grupo.itens.length > 1 && (
              <p className="check-question-position" aria-live="polite">
                Pergunta {indiceItem + 1} de {grupo.itens.length} neste grupo
              </p>
            )}
            {grupo && grupo.itens.length > 1 && (
              <nav
                className="check-question-navigation check-sequence"
                aria-label="Avançar entre perguntas"
              >
                <button disabled={!podeVoltar} onClick={() => painel.current?.trocar(-1)}>
                  Pergunta anterior
                </button>
                <button disabled={!podeAvancar} onClick={() => painel.current?.trocar(1)}>
                  Próxima pergunta
                </button>
              </nav>
            )}
            <nav className="check-sequence" aria-label="Avançar entre grupos">
              <button
                disabled={indiceGrupo <= 0}
                onClick={() => {
                  mudarGrupo(modelo.grupos[indiceGrupo - 1].id)
                }}
              >
                <span className="check-arrow-back">
                  <Icone nome="seta" tamanho={15} />
                </span>
                Grupo anterior
              </button>
              <button
                disabled={indiceGrupo >= modelo.grupos.length - 1}
                onClick={() => {
                  mudarGrupo(modelo.grupos[indiceGrupo + 1].id)
                }}
              >
                Próximo grupo <Icone nome="seta" tamanho={15} />
              </button>
            </nav>
          </section>
        </div>
      </div>
      {!tela.modoDemo && (
        <footer className="check-actions">
          <p role="status">
            {salvando ? 'Salvando rascunho…' : tela.aviso || 'Salve para conservar suas respostas.'}
          </p>
          <button
            className="check-save"
            disabled={!editavel}
            onClick={() => void tela.salvarRascunho()}
          >
            {salvando ? 'Salvando…' : 'Salvar rascunho'}
          </button>
        </footer>
      )}
    </main>
  )
}
