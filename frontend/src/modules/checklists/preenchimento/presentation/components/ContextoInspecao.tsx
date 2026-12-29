import { Icone, IconeEquipamento } from '../../../../../components/Icone'
import type { Equipamento } from '../../../../equipamentos/api/domain'
import type { ModeloChecklist } from '../../domain/dados'
import '../styles/checklist-contexto.css'
import { SeletorEquipamento } from './SeletorEquipamento'

type Props = {
  modelo: ModeloChecklist
  equipamentos: Equipamento[]
  equipamentoId: string
  equipamentoApi?: string
  demonstrativo: boolean
  salvando: boolean
  respondidos: number
  totalItens: number
  progresso: number
  totalPendencias: number
  aoSelecionarEquipamento: (id: string) => void
}

export function ContextoInspecao(props: Props) {
  const { modelo, totalPendencias } = props
  const equipamento = props.equipamentos.find((item) => item.id === props.equipamentoId)
  return (
    <section className="check-context" aria-label="Dados da inspeção">
      <div className="check-identity">
        <span className="check-equipment-icon">
          <IconeEquipamento categoria={equipamento?.categoria} />
        </span>
        <div className="check-identity-fields">
          {props.demonstrativo ? (
            <SeletorEquipamento
              equipamentos={props.equipamentos}
              valor={props.equipamentoId}
              desabilitado={props.salvando}
              aoSelecionar={props.aoSelecionarEquipamento}
            />
          ) : (
            <div>
              <span>Equipamento</span>
              <strong>{props.equipamentoApi}</strong>
            </div>
          )}
          <div className="check-model" key={`${props.equipamentoId}:${modelo.id}`}>
            <span>
              <Icone nome="inspecoes" tamanho={14} /> Modelo de inspeção
            </span>
            <strong>{modelo.nome}</strong>
            <small>
              {modelo.tipo} · Versão {modelo.versao}
            </small>
          </div>
        </div>
      </div>
      <div className="check-progress">
        <div
          className="check-progress-ring"
          role="progressbar"
          aria-label="Itens respondidos"
          aria-valuenow={props.progresso}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <svg viewBox="0 0 72 72" aria-hidden="true">
            <circle className="check-ring-track" cx="36" cy="36" r="30" />
            <circle
              className="check-ring-fill"
              cx="36"
              cy="36"
              r="30"
              pathLength="100"
              strokeDasharray="100"
              strokeDashoffset={100 - props.progresso}
            />
            <circle className="check-ring-inner" cx="36" cy="36" r="25" />
          </svg>
          <strong key={props.progresso} className="check-value-swap">
            {props.progresso}%
          </strong>
        </div>
        <div className="check-progress-copy">
          <h2>
            <Icone nome="checklist" tamanho={18} /> Preenchimento
          </h2>
          <p>
            {props.respondidos} de {props.totalItens} itens respondidos
          </p>
        </div>
        <div className="check-progress-notice" role="note" aria-label="Requisitos do preenchimento">
          <strong>{totalPendencias} requisitos pendentes</strong>
          <p>Confira observações e evidências.</p>
        </div>
      </div>
    </section>
  )
}
