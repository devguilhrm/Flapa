import { useId } from 'react'
import type {
  AplicabilidadeMedidor,
  ConfiguracaoMedidores,
} from '../../../../equipamentos/api/domain'
import type { PreparacaoInspecao } from '../../domain/preparacao'
import { usePreparacaoChecklist } from '../hooks/usePreparacaoChecklist'
import '../styles/PreparacaoChecklist.css'

const aplicabilidade: Record<AplicabilidadeMedidor, string> = {
  UNCONFIGURED: 'não configurado',
  NOT_APPLICABLE: 'não aplicável',
  OPTIONAL: 'opcional',
  REQUIRED: 'obrigatório para selar',
}

export function PreparacaoChecklist({
  inicial,
  local = false,
  configuracao,
  editavel,
  ocupado,
  pendente,
  gravar,
  aoEditar,
  recarregar,
}: {
  configuracao?: ConfiguracaoMedidores
  local?: boolean
  inicial?: PreparacaoInspecao
  editavel: boolean
  ocupado: boolean
  pendente: boolean
  gravar: (id: string, conteudo: PreparacaoInspecao) => Promise<boolean>
  aoEditar: (pendente: boolean) => void
  recarregar: () => Promise<void>
}) {
  const camposId = useId()
  const estado = usePreparacaoChecklist(inicial, gravar, aoEditar)
  const bloqueado = !editavel || ocupado || estado.iniciada
  return (
    <form
      aria-label="Preparação da inspeção"
      className="preparacao-checklist panel"
      onSubmit={(evento) => {
        evento.preventDefault()
        void estado.salvar()
      }}
    >
      <header>
        <h2>Preparação da inspeção</h2>
        <p>Registre o contexto e apenas os medidores presentes no equipamento.</p>
      </header>
      <fieldset disabled={bloqueado}>
        <legend className="visually-hidden">Dados da execução</legend>
        <label>
          Local
          <input
            value={estado.conteudo.local}
            maxLength={200}
            onChange={(evento) => estado.alterar({ local: evento.target.value })}
          />
        </label>
        <label>
          Operador
          <input
            value={estado.conteudo.operador}
            maxLength={200}
            onChange={(evento) => estado.alterar({ operador: evento.target.value })}
          />
        </label>
        <label>
          Horímetro (h)
          {configuracao && (
            <small id={`${camposId}-horimetro`}>{aplicabilidade[configuracao.hourMeter]}</small>
          )}
          <input
            aria-label="Horímetro (h)"
            aria-describedby={configuracao ? `${camposId}-horimetro` : undefined}
            disabled={configuracao?.hourMeter === 'NOT_APPLICABLE'}
            inputMode="decimal"
            value={estado.conteudo.horimetro}
            onChange={(evento) =>
              estado.alterar({ horimetro: evento.target.value.replace(',', '.') })
            }
          />
        </label>
        <label>
          Hodômetro (km)
          {configuracao && (
            <small id={`${camposId}-hodometro`}>{aplicabilidade[configuracao.odometer]}</small>
          )}
          <input
            aria-label="Hodômetro (km)"
            aria-describedby={configuracao ? `${camposId}-hodometro` : undefined}
            disabled={configuracao?.odometer === 'NOT_APPLICABLE'}
            inputMode="numeric"
            value={estado.conteudo.quilometragem}
            onChange={(evento) => estado.alterar({ quilometragem: evento.target.value })}
          />
        </label>
        <label>
          Instante da leitura
          <input
            aria-describedby="preparacao-fuso"
            type="datetime-local"
            value={estado.horario}
            onChange={(evento) => estado.alterarHorario(evento.target.value)}
          />
        </label>
        <small id="preparacao-fuso">Horário de Recife informado pelo executor.</small>
        <label className="preparacao-observacao">
          Motivo da correção de leitura selada
          <textarea
            maxLength={4000}
            rows={2}
            value={estado.conteudo.motivoCorrecao ?? ''}
            onChange={(evento) => estado.alterar({ motivoCorrecao: evento.target.value })}
          />
        </label>
        <small>Alterar leitura herdada de uma revisão selada exige decisão do gestor.</small>
        <label className="preparacao-observacao">
          Observação geral
          <textarea
            rows={2}
            maxLength={4000}
            value={estado.conteudo.observacao}
            onChange={(evento) => estado.alterar({ observacao: evento.target.value })}
          />
        </label>
      </fieldset>
      {estado.erro && (
        <div role="alert">
          <p>{estado.erro}</p>
          <button
            type="button"
            className="button secondary"
            disabled={ocupado}
            onClick={() => void recarregar()}
          >
            Descartar preparação local e recarregar
          </button>
        </div>
      )}
      {pendente && !estado.erro && (
        <p role="status">Alterações da preparação ainda não enviadas.</p>
      )}
      {estado.salva && (
        <p role="status">
          {local
            ? 'Preparação salva no dispositivo; envio pendente.'
            : 'Preparação salva na plataforma.'}
        </p>
      )}
      {editavel && (
        <button type="submit" className="button secondary" disabled={ocupado || estado.enviando}>
          {estado.enviando
            ? 'Salvando preparação...'
            : estado.iniciada
              ? 'Reenviar preparação'
              : 'Salvar preparação'}
        </button>
      )}
    </form>
  )
}
