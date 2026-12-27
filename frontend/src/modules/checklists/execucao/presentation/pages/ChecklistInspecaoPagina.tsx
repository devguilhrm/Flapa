import { DecisaoLiberacao } from '../../../../equipamentos/api/presentation/DecisaoLiberacao'
import { ContinuidadeChecklist } from '../components/ContinuidadeChecklist'
import { consultarEvidencia } from '../../../../../app/composicao/evidencias-checklist'
import { HistoricoRevisoesChecklist } from '../components/HistoricoRevisoesChecklist'
import { RetificacaoChecklist } from '../components/RetificacaoChecklist'
import { useState } from 'react'
import { PreparacaoChecklist } from '../components/PreparacaoChecklist'
import { EsqueletoCards } from '../../../../../components/feedback/EsqueletoCards'
import { Link, useSearchParams } from 'react-router-dom'
import { IconeEquipamento } from '../../../../../components/Icone'
import { CabecalhoOperacional } from '../../../../../components/layout/CabecalhoOperacional'
import { FormularioChecklist } from '../components/FormularioChecklist'
import { useExecucaoChecklist } from '../hooks/useExecucaoChecklist'
import { useConclusaoChecklist } from '../hooks/useConclusaoChecklist'
import { ConclusaoChecklist } from '../components/ConclusaoChecklist'
import '../styles/ChecklistPagina.css'
import '../styles/ChecklistInspecaoPagina.css'
import '../styles/ChecklistWorkspace.css'
export function PaginaChecklistInspecao({
  inspecaoId,
  central = false,
}: { inspecaoId?: string; central?: boolean } = {}) {
  const {
    dados,
    respostas,
    estado,
    erro,
    grupos,
    pendenciasPorItem,
    atualizar,
    anexar,
    removerEvidencia,
    evidenciaOcupada,
    salvarPreparacao,
    preparacaoBloqueada,
    salvar,
    recarregarSemConflito,
    recarregando,
    modoDemo,
  } = useExecucaoChecklist(inspecaoId, central)
  const [preparacaoSuja, definirPreparacaoSuja] = useState(false)
  const [continuidadeOcupada, definirContinuidadeOcupada] = useState(false)
  const [parametros] = useSearchParams()
  const conclusao = useConclusaoChecklist(
    dados,
    respostas,
    parametros.get('programacaoId') ?? undefined,
    recarregarSemConflito,
  )
  if (erro && !dados)
    return (
      <main className="pagina-checklist pagina-operacional">
        <div className="notice checklist-notice" role="alert">
          {erro}
        </div>
      </main>
    )
  if (!dados)
    return (
      <main className="pagina-checklist pagina-operacional">
        <EsqueletoCards formato="lista" rotulo="Carregando inspeção e checklist" />
      </main>
    )

  const revisaoEditavel =
    dados.revisao.podeEditar && !['SELADA', 'CANCELADA'].includes(dados.revisao.status)
  const editavel =
    revisaoEditavel &&
    !conclusao.aberto &&
    !preparacaoBloqueada &&
    !continuidadeOcupada &&
    !dados.continuidade?.conflito
  const total = grupos.reduce((soma, grupo) => soma + grupo.total, 0)
  const respondidos = grupos.reduce((soma, grupo) => soma + grupo.respondidos, 0)
  const progresso = total ? Math.round((respondidos / total) * 100) : 0
  const quantidadePendencias = Object.values(pendenciasPorItem).reduce(
    (soma, pendencias) => soma + pendencias.length,
    0,
  )
  return (
    <main className="pagina-checklist pagina-operacional checklist-execucao t-skel-dados-revelados">
      <CabecalhoOperacional
        contexto={`INSPEÇÕES / ${dados.inspecao.codigo} / REVISÃO ${dados.revisao.numero}`}
        titulo={dados.checklist.nome}
        descricao={
          <span className="identidade-frota">
            <IconeEquipamento categoria={dados.inspecao.categoria} />
            {dados.inspecao.equipamento} · Inspetor {dados.inspecao.inspetor} · Versão{' '}
            {dados.checklist.versao}
          </span>
        }
        detalhe={
          estado === 'Salvo'
            ? modoDemo
              ? 'Rascunho salvo neste dispositivo'
              : dados.continuidade?.local
                ? 'Dados salvos no dispositivo'
                : 'Respostas salvas na plataforma'
            : `${modoDemo ? 'Rascunho neste dispositivo' : dados.continuidade?.local ? 'Edição offline' : 'Revisão central'} · ${estado}`
        }
        acao={
          editavel && (
            <button className="button primary" type="button" onClick={() => void salvar()}>
              Salvar rascunho
            </button>
          )
        }
      />

      <div
        className={`estado-salvamento estado-${estado.toLowerCase().replaceAll(' ', '-')}`}
        role="status"
        aria-live="polite"
      >
        {estado}
      </div>
      {erro && (
        <div className="notice checklist-notice" role="alert">
          {erro}
          {estado === 'Conflito de versão' && (
            <button
              className="button secondary"
              type="button"
              disabled={recarregando}
              onClick={() => void recarregarSemConflito()}
            >
              {recarregando ? 'Recarregando...' : 'Descartar alterações locais e recarregar'}
            </button>
          )}
        </div>
      )}
      {!revisaoEditavel && (
        <div className="notice checklist-bloqueio" role="status">
          Esta revisão está somente para consulta ({dados.revisao.status.toLocaleLowerCase('pt-BR')}
          ).
        </div>
      )}

      {dados.revisao.historica && (
        <Link className="button secondary" to={`/inspecoes/${dados.inspecao.id}/checklist`}>
          Voltar à revisão atual
        </Link>
      )}
      <section className="progresso-checklist panel" aria-label="Progresso do checklist">
        <div className="progresso-cabecalho">
          <div>
            <h2>Progresso</h2>
            <p>
              {respondidos} de {total} itens respondidos
            </p>
            <small>{quantidadePendencias} requisitos pendentes</small>
          </div>
          <strong>{progresso}%</strong>
        </div>
        <div
          className="barra-progresso"
          role="progressbar"
          aria-valuenow={progresso}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <span style={{ width: `${progresso}%` }} />
        </div>
      </section>

      {!modoDemo && revisaoEditavel && (
        <ContinuidadeChecklist
          dados={dados}
          respostas={respostas}
          bloqueado={estado !== 'Salvo' || evidenciaOcupada || preparacaoSuja || conclusao.enviando}
          recarregar={recarregarSemConflito}
          aoOcupar={definirContinuidadeOcupada}
        />
      )}
      {!modoDemo && (
        <PreparacaoChecklist
          key={`preparacao-${dados.revisao.id}`}
          inicial={dados.preparacao}
          local={dados.continuidade?.local}
          configuracao={dados.configuracaoMedidores}
          editavel={revisaoEditavel && !conclusao.aberto && !dados.continuidade?.conflito}
          ocupado={evidenciaOcupada || conclusao.enviando || continuidadeOcupada}
          pendente={preparacaoSuja}
          gravar={salvarPreparacao}
          aoEditar={definirPreparacaoSuja}
          recarregar={recarregarSemConflito}
        />
      )}
      <FormularioChecklist
        grupos={grupos}
        respostas={respostas}
        atualizar={atualizar}
        anexar={(id, evento) => void anexar(id, evento)}
        removerEvidencia={dados.continuidade?.local ? undefined : removerEvidencia}
        consultarEvidencia={
          modoDemo
            ? undefined
            : (item, id, signal) => consultarEvidencia(respostas[item], id, signal)
        }
        evidenciaOcupada={evidenciaOcupada}
        editavel={editavel}
        pendencias={pendenciasPorItem}
        observacaoRotulo="Observação obrigatória"
      />
      <footer className="acoes-checklist">
        <span>
          {total - respondidos} {total - respondidos === 1 ? 'item pendente' : 'itens pendentes'}{' '}
          <small className="estado-rodape-checklist">{estado}</small>
        </span>
        {editavel && (
          <button className="button primary" type="button" onClick={() => void salvar()}>
            Salvar rascunho
          </button>
        )}
      </footer>
      {!modoDemo && dados.revisoes && (
        <HistoricoRevisoesChecklist
          ordemId={dados.inspecao.id}
          revisoes={dados.revisoes}
          ocupado={conclusao.enviando || evidenciaOcupada}
        />
      )}
      {!modoDemo && dados.revisao.status === 'SELADA' && dados.revisao.podeRetificar !== false && (
        <RetificacaoChecklist
          key={`retificacao-${dados.revisao.id}`}
          origemId={dados.revisao.id}
          ocupado={conclusao.enviando || conclusao.baixando || evidenciaOcupada}
          recarregar={recarregarSemConflito}
        />
      )}
      {!modoDemo && !dados.revisao.historica && dados.revisao.status !== 'CANCELADA' && (
        <ConclusaoChecklist
          estado={conclusao}
          dados={dados}
          habilitado={
            estado === 'Salvo' &&
            !dados.continuidade?.local &&
            !continuidadeOcupada &&
            !evidenciaOcupada &&
            !preparacaoSuja &&
            quantidadePendencias === 0
          }
        />
      )}
      {!modoDemo && dados.inspecao.equipamentoId && (
        <DecisaoLiberacao
          equipamentoId={dados.inspecao.equipamentoId}
          revisaoId={
            dados.revisao.status === 'SELADA' && !dados.revisao.historica
              ? dados.revisao.id
              : undefined
          }
        />
      )}
    </main>
  )
}
