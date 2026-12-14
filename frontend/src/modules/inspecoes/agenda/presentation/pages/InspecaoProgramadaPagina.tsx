import { Link, useSearchParams } from 'react-router-dom'
import { CabecalhoOperacional } from '../../../../../components/layout/CabecalhoOperacional'
import { ExecucaoChecklist } from '../../../../checklists/api/presentation/ExecucaoChecklist'
import { useInicioProgramado } from '../hooks/useInicioProgramado'

export function InspecaoProgramadaPagina() {
  const [parametros] = useSearchParams()
  const estado = useInicioProgramado(parametros.get('programacaoId') ?? '')
  if (estado.execucao)
    return (
      <ExecucaoChecklist
        key={estado.execucao.ordemId}
        inspecaoId={estado.execucao.ordemId}
        central
      />
    )
  const item = estado.programacao
  return (
    <main className="pagina-atribuicoes pagina-operacional">
      <CabecalhoOperacional
        contexto="OPERAÇÃO / INSPEÇÃO PROGRAMADA"
        titulo="Preparar inspeção"
        descricao="Confira a programação antes de iniciar."
      />
      {estado.carregando && <p role="status">Consultando programação…</p>}
      {estado.erro && (
        <div role="alert">
          <p>{estado.erro}</p>
          <button
            type="button"
            className="button secondary"
            disabled={estado.enviando}
            onClick={estado.atualizar}
          >
            Atualizar programação
          </button>
        </div>
      )}
      {item && !estado.carregando && (
        <section className="atribuicoes-painel" aria-label="Programação selecionada">
          <h2>{item.frota}</h2>
          <p>
            {item.equipamento} · {item.inspetor} · {item.frente}
          </p>
          <p>{item.checklist}</p>
          {item.situacao !== 'PENDENTE' ? (
            <p role="status">Esta programação está {item.situacao.toLocaleLowerCase('pt-BR')}.</p>
          ) : (
            <form
              onSubmit={(evento) => {
                evento.preventDefault()
                void estado.iniciar()
              }}
            >
              {!item.central?.checklistVersionId && (
                <label>
                  Checklist
                  <select
                    required
                    disabled={estado.enviando}
                    value={estado.checklist}
                    onChange={(evento) => estado.definirChecklist(evento.target.value)}
                  >
                    <option value="">Selecione o checklist</option>
                    {estado.modelos.map((modelo) => (
                      <option key={modelo.id} value={modelo.id}>
                        {modelo.nome}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <button
                type="submit"
                className="button primary"
                disabled={!estado.checklist || estado.enviando}
              >
                {estado.enviando ? 'Iniciando inspeção…' : 'Iniciar inspeção'}
              </button>
            </form>
          )}
        </section>
      )}
      <Link to="/inspecoes">Voltar às inspeções</Link>
    </main>
  )
}
