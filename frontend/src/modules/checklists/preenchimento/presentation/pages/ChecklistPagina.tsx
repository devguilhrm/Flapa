import { useState } from 'react'
import { EsqueletoCards } from '../../../../../components/feedback/EsqueletoCards'
import { Icone } from '../../../../../components/Icone'
import { consultarPendencias } from '../../domain/pendencias'
import { AreaRespostas } from '../components/AreaRespostas'
import { ContextoInspecao } from '../components/ContextoInspecao'
import { NavegacaoGrupos } from '../components/NavegacaoGrupos'
import { useChecklist } from '../hooks/useChecklist'
import '../styles/checklist.css'
import '../styles/checklist-formulario.css'
import '../styles/checklist-movimento.css'

export function PaginaChecklist() {
  const tela = useChecklist()
  const [selecao, definirSelecao] = useState({ grupoId: '', ultimoItem: false })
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
  const pendencias = consultarPendencias(modelo.grupos, respostas, tela.modoDemo)
  const totalPendencias = Object.values(pendencias).reduce(
    (total, mensagens) => total + mensagens.length,
    0,
  )
  const grupo = modelo.grupos.find((item) => item.id === selecao.grupoId) ?? modelo.grupos[0]
  const indiceGrupo = modelo.grupos.findIndex((item) => item.id === grupo?.id)
  const editavel =
    !salvando &&
    (tela.modoDemo ||
      Boolean(tela.dadosApi?.revisao.podeEditar && tela.dadosApi.revisao.status === 'RASCUNHO'))
  function mudarGrupo(id: string) {
    definirSelecao({ grupoId: id, ultimoItem: false })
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
            {grupo && (
              <AreaRespostas
                key={`${tela.equipamentoId}:${grupo.id}`}
                itens={grupo.itens}
                respostas={respostas}
                pendencias={pendencias}
                editavel={editavel}
                demonstrativo={tela.modoDemo}
                atualizar={tela.atualizar}
                anexar={tela.anexar}
                iniciarNoUltimoItem={selecao.ultimoItem}
                mudarGrupo={(direcao) => {
                  const destino = modelo.grupos[indiceGrupo + direcao]
                  if (destino) definirSelecao({ grupoId: destino.id, ultimoItem: direcao === -1 })
                }}
              />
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
    </main>
  )
}
