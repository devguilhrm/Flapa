import '../styles/CardAgenda.css'
import { useState, type FormEvent } from 'react'
import type { Agendamento } from '../../domain/dados'
import GlideSelect from './GlideSelect'

const dataLocal = (item: Agendamento) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(
    new Date(item.programadaPara),
  )
const horaLocal = (item: Agendamento) =>
  new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(item.programadaPara))

export function FormularioEdicaoExemplo({
  item,
  aoSalvar,
  aoCancelar,
}: {
  item: Agendamento
  aoSalvar: (item: Agendamento) => void
  aoCancelar: () => void
}) {
  const [erro, definirErro] = useState('')
  const [situacao, definirSituacao] = useState<Agendamento['situacao']>(item.situacao)
  function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const dados = new FormData(evento.currentTarget)
    const data = String(dados.get('data') ?? '')
    const hora = String(dados.get('hora') ?? '')
    const programadaPara = `${data}T${hora}:00-03:00`
    if (!Number.isFinite(Date.parse(programadaPara))) {
      definirErro('Informe data e horário válidos.')
      return
    }
    try {
      aoSalvar({
        ...item,
        inspetor: String(dados.get('inspetor') ?? '').trim(),
        operador: String(dados.get('operador') ?? '').trim() || null,
        placa:
          String(dados.get('placa') ?? '')
            .trim()
            .toUpperCase() || null,
        programadaPara,
        situacao,
      })
    } catch (falha) {
      definirErro(falha instanceof Error ? falha.message : 'Não foi possível salvar a inspeção.')
    }
  }
  return (
    <form
      className="agenda-formulario"
      aria-label={`Editar inspeção de exemplo de ${item.frota}`}
      onSubmit={salvar}
    >
      <div className="agenda-form-cabecalho">
        <h3>Editar inspeção agendada</h3>
      </div>
      <p className="agenda-exemplo-identidade">
        <strong>Frota {item.frota}</strong>
        <span>
          Placa {item.placa || 'não informada'} · Operador {item.operador || 'não informado'}
        </span>
        <small>
          {item.equipamento} · {item.checklist}
        </small>
      </p>
      <div className="agenda-form-grade">
        <label>
          Inspetor
          <input name="inspetor" required maxLength={100} defaultValue={item.inspetor} />
        </label>
        <label>
          Operador
          <input name="operador" maxLength={100} defaultValue={item.operador ?? ''} />
        </label>
        <label>
          Placa
          <input name="placa" maxLength={10} defaultValue={item.placa ?? ''} />
        </label>
        <label>
          Data
          <input name="data" type="date" required defaultValue={dataLocal(item)} />
        </label>
        <label>
          Horário
          <input name="hora" type="time" required defaultValue={horaLocal(item)} />
        </label>
        <div className="agenda-campo-situacao">
          <span>Situação</span>
          <GlideSelect
            options={[
              { value: 'PENDENTE', label: 'Prevista' },
              { value: 'ATENDIDA', label: 'Realizada' },
              { value: 'CANCELADA', label: 'Cancelada' },
            ]}
            value={situacao}
            onChange={(valor) => definirSituacao(valor as Agendamento['situacao'])}
            ariaLabel="Situação"
            showTags={false}
            accentColor="#1769aa"
            surfaceColor="var(--flapa-superficie)"
            highlightColor="var(--flapa-superficie-suave)"
            textColor="var(--flapa-texto)"
            size="lg"
            radius={10}
            menuWidth={176}
            placement="bottom"
            align="left"
            glideDuration={220}
            rememberPosition
          />
        </div>
      </div>
      {erro && (
        <p className="agenda-erro t-erro-formulario" role="alert">
          {erro}
        </p>
      )}
      <div className="agenda-form-acoes">
        <button type="button" className="button secondary" onClick={aoCancelar}>
          Cancelar
        </button>
        <button type="submit" className="button primary">
          Salvar alterações
        </button>
      </div>
    </form>
  )
}
