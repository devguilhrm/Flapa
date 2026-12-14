import { EsqueletoCards } from '../../../../../components/feedback/EsqueletoCards'
import { useSearchParams } from 'react-router-dom'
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
    salvar,
    recarregarSemConflito,
    recarregando,
    modoDemo,
  } = useExecucaoChecklist(inspecaoId, central)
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
  const editavel = revisaoEditavel && !conclusao.aberto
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
        detalhe={modoDemo ? 'Rascunho salvo neste dispositivo' : 'Respostas salvas na plataforma'}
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

      <FormularioChecklist
        grupos={grupos}
        respostas={respostas}
        atualizar={atualizar}
        anexar={(id, evento) => void anexar(id, evento)}
        removerEvidencia={removerEvidencia}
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
      {!modoDemo && dados.revisao.status !== 'CANCELADA' && (
        <ConclusaoChecklist
          estado={conclusao}
          dados={dados}
          habilitado={estado === 'Salvo' && !evidenciaOcupada && quantidadePendencias === 0}
        />
      )}
    </main>
  )
}
