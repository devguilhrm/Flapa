import { useState } from 'react'
import { EsqueletoCards } from '../../../../../components/feedback/EsqueletoCards'
import { SuccessCheck } from '../../../../../components/feedback/SuccessCheck'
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
  const [grupoSelecionado, selecionarGrupo] = useState('')
  const { modelo, respostas, salvando } = tela
  const [somentePendentes, filtrarPendentes] = useState(false)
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
  const grupo = modelo.grupos.find((item) => item.id === grupoSelecionado) ?? modelo.grupos[0]
  const indiceGrupo = modelo.grupos.findIndex((item) => item.id === grupo?.id)
  const editavel =
    !salvando &&
    (tela.modoDemo ||
      Boolean(tela.dadosApi?.revisao.podeEditar && tela.dadosApi.revisao.status === 'RASCUNHO'))
  function mudarGrupo(id: string) {
    selecionarGrupo(id)
    filtrarPendentes(false)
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
              <button
                className="check-filter"
                aria-pressed={somentePendentes}
                onClick={() => filtrarPendentes(!somentePendentes)}
              >
                <Icone nome="filtros" tamanho={14} />
                Só pendentes
              </button>
            </header>
            {!tela.modoDemo && !tela.dadosApi?.revisao.podeEditar && (
              <p className="check-empty" role="status">
                Esta revisão está disponível somente para consulta.
              </p>
            )}
            {grupo && (
              <AreaRespostas
                key={`${tela.equipamentoId}:${grupo.id}`}
                itens={grupo.itens.filter((item) => !somentePendentes || pendencias[item.id])}
                respostas={respostas}
                pendencias={pendencias}
                editavel={editavel}
                demonstrativo={tela.modoDemo}
                atualizar={tela.atualizar}
                anexar={tela.anexar}
              />
            )}
            <nav className="check-sequence" aria-label="Avançar entre grupos">
              <button
                disabled={indiceGrupo <= 0}
                onClick={() => {
                  selecionarGrupo(modelo.grupos[indiceGrupo - 1].id)
                  filtrarPendentes(false)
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
                  selecionarGrupo(modelo.grupos[indiceGrupo + 1].id)
                  filtrarPendentes(false)
                }}
              >
                Próximo grupo <Icone nome="seta" tamanho={15} />
              </button>
            </nav>
          </section>
        </div>
      </div>
      <footer className="check-actions">
        <div>
          <strong>
            <Icone nome="checklist" tamanho={15} />
            {tela.itens.length - tela.respondidos}{' '}
            {tela.itens.length - tela.respondidos === 1 ? 'item pendente' : 'itens pendentes'}
          </strong>
          <p role="status">
            {salvando ? 'Salvando rascunho…' : tela.aviso || 'Salve para conservar suas respostas.'}
          </p>
          {tela.erroSalvamento && <p role="alert">{tela.erroSalvamento}</p>}
        </div>
        <button
          className="check-save"
          disabled={!editavel}
          onClick={() => void tela.salvarRascunho()}
        >
          {!salvando && tela.aviso.startsWith('Rascunho salvo') && <SuccessCheck tamanho={18} />}
          {!tela.aviso.startsWith('Rascunho salvo') && <Icone nome="inspecoes" tamanho={17} />}
          {salvando ? 'Salvando…' : 'Salvar rascunho'}
        </button>
      </footer>
    </main>
  )
}
