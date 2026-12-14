import type { DadosExecucaoChecklist } from '../../domain/dados'
import type { GravidadeAnomalia } from '../../domain/conclusao'
import type { useConclusaoChecklist } from '../hooks/useConclusaoChecklist'
import '../styles/ConclusaoChecklist.css'

const gravidades: { valor: GravidadeAnomalia; nome: string }[] = [
  { valor: 'LOW', nome: 'Baixa' },
  { valor: 'MEDIUM', nome: 'Média' },
  { valor: 'HIGH', nome: 'Alta' },
  { valor: 'CRITICAL', nome: 'Crítica' },
]

export function ConclusaoChecklist({
  estado,
  dados,
  habilitado,
}: {
  estado: ReturnType<typeof useConclusaoChecklist>
  dados: DadosExecucaoChecklist
  habilitado: boolean
}) {
  if (estado.resultado)
    return (
      <section className="checklist-conclusao panel" aria-label="Conclusão da inspeção">
        <p role="status">
          {estado.resultado.atendida
            ? 'Inspeção concluída, PDF emitido e programação atendida.'
            : 'Inspeção concluída e PDF emitido.'}
        </p>
        <button
          type="button"
          className="button primary"
          disabled={estado.baixando}
          onClick={() => void estado.baixar()}
        >
          {estado.baixando ? 'Baixando PDF…' : 'Baixar PDF'}
        </button>
        {estado.erro && <p role="alert">{estado.erro}</p>}
      </section>
    )
  if (!estado.aberto)
    return (
      <section className="checklist-conclusao panel" aria-label="Conclusão da inspeção">
        <button
          type="button"
          className="button primary"
          disabled={!habilitado}
          onClick={estado.abrir}
        >
          Revisar e concluir inspeção
        </button>
        {!habilitado && (
          <p>Salve as respostas e resolva os requisitos pendentes antes de concluir.</p>
        )}
      </section>
    )
  return (
    <section className="checklist-conclusao panel" aria-labelledby="titulo-conclusao-checklist">
      <h2 id="titulo-conclusao-checklist">Revisar e concluir inspeção</h2>
      <p>
        {dados.inspecao.codigo} · {dados.inspecao.equipamento} · Revisão {dados.revisao.numero}
      </p>
      {estado.carregandoCatalogo && <p role="status">Consultando classificações…</p>}
      {estado.erroCatalogo && (
        <p role="alert">
          {estado.erroCatalogo}{' '}
          <button type="button" onClick={estado.atualizarCatalogo}>
            Tentar consultar novamente
          </button>
        </p>
      )}
      <form
        onSubmit={(evento) => {
          evento.preventDefault()
          void estado.confirmar()
        }}
      >
        <fieldset disabled={estado.iniciada}>
          <legend>Confirmação do conteúdo</legend>
          {estado.anomalias.map((anomalia) => {
            const item = dados.checklist.grupos
              .flatMap((grupo) => grupo.itens)
              .find((pergunta) => pergunta.id === anomalia.itemId)
            if (anomalia.existente)
              return (
                <fieldset key={anomalia.id} className="checklist-classificacao" disabled>
                  <legend>
                    {item?.codigo} · {item?.descricao}
                  </legend>
                  <p>
                    NC já registrada ·{' '}
                    {gravidades.find((gravidade) => gravidade.valor === anomalia.gravidade)?.nome}
                  </p>
                  <p>{anomalia.descricao}</p>
                  <small>
                    Classificação preservada da revisão anterior. O tratamento desta NC permanece
                    separado da retificação.
                  </small>
                </fieldset>
              )
            return (
              <fieldset key={anomalia.id} className="checklist-classificacao">
                <legend>
                  {item?.codigo} · {item?.descricao}
                </legend>
                <label>
                  Componente
                  <select
                    required
                    value={anomalia.componenteId}
                    onChange={(evento) =>
                      estado.alterarAnomalia(anomalia.id, { componenteId: evento.target.value })
                    }
                  >
                    <option value="">Selecione o componente</option>
                    {estado.componentes.map((componente) => (
                      <option key={componente.id} value={componente.id}>
                        {componente.nome}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Tipo de defeito
                  <select
                    required
                    value={anomalia.tipoDefeitoId}
                    onChange={(evento) =>
                      estado.alterarAnomalia(anomalia.id, { tipoDefeitoId: evento.target.value })
                    }
                  >
                    <option value="">Selecione o tipo</option>
                    {estado.defeitos.map((defeito) => (
                      <option key={defeito.id} value={defeito.id}>
                        {defeito.nome}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Criticidade
                  <select
                    required
                    value={anomalia.gravidade}
                    onChange={(evento) => {
                      const gravidade = gravidades.find(
                        (opcao) => opcao.valor === evento.target.value,
                      )
                      if (gravidade)
                        estado.alterarAnomalia(anomalia.id, { gravidade: gravidade.valor })
                    }}
                  >
                    <option value="">Selecione a criticidade</option>
                    {gravidades.map((gravidade) => (
                      <option key={gravidade.valor} value={gravidade.valor}>
                        {gravidade.nome}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Descrição da não conformidade
                  <textarea
                    required
                    value={anomalia.descricao}
                    onChange={(evento) =>
                      estado.alterarAnomalia(anomalia.id, { descricao: evento.target.value })
                    }
                  />
                </label>
              </fieldset>
            )
          })}
          <label className="checklist-confirmacao-conteudo">
            <input
              type="checkbox"
              required
              checked={estado.concordou}
              onChange={(evento) => estado.definirConcordou(evento.target.checked)}
            />
            Confirmo o conteúdo desta revisão e sua conclusão.
          </label>
        </fieldset>
        {estado.erro && <p role="alert">{estado.erro}</p>}
        <div className="checklist-conclusao-acoes">
          {estado.iniciada && estado.erro && (
            <button
              type="button"
              className="button secondary"
              disabled={estado.enviando}
              onClick={() => void estado.descartarClassificacao()}
            >
              Descartar classificação e recarregar revisão
            </button>
          )}
          {!estado.iniciada && (
            <button type="button" className="button secondary" onClick={estado.fechar}>
              Voltar à edição
            </button>
          )}
          <button
            type="submit"
            className="button primary"
            disabled={
              !estado.concordou ||
              estado.enviando ||
              estado.carregandoCatalogo ||
              Boolean(estado.erroCatalogo)
            }
          >
            {estado.enviando
              ? 'Concluindo inspeção…'
              : estado.iniciada
                ? 'Retomar conclusão'
                : 'Confirmar conclusão'}
          </button>
        </div>
      </form>
    </section>
  )
}
