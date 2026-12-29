import '../styles/CardAgenda.css'
import { useState, type FormEvent } from 'react'
import { agendarInspecao } from '../../../../../app/composicao/agenda'
import { CardResize } from '../../../../../components/layout/CardResize'
import type { PedidoAgenda } from '../../application/agendar'
import {
  diaAgenda,
  type Agendamento,
  type EquipamentoAgenda,
  type ModeloAgenda,
} from '../../domain/dados'

export function FormularioAgendamento({
  equipamentos,
  modelos,
  dia,
  aoSalvar,
  aoCancelar,
  edicao,
  equipamentoInicial,
  horarioInicial,
  inspetorInicial,
  duracaoInicial,
  validarPedido,
  salvarAgendamento = agendarInspecao,
}: {
  equipamentos: EquipamentoAgenda[]
  modelos: ModeloAgenda[]
  dia: string
  aoSalvar: (item: Agendamento) => void
  aoCancelar: () => void
  edicao?: Agendamento
  equipamentoInicial?: string
  horarioInicial?: string
  inspetorInicial?: string
  duracaoInicial?: number
  validarPedido?: (pedido: PedidoAgenda) => void
  salvarAgendamento?: typeof agendarInspecao
}) {
  const [equipamentoId, definirEquipamento] = useState(
    edicao?.equipamentoId ?? equipamentoInicial ?? '',
  )
  const [erro, definirErro] = useState('')
  const categoria = equipamentos.find((item) => item.id === equipamentoId)?.categoria
  const publicados = modelos.filter((item) => item.status === 'PUBLICADO')
  const opcoes = equipamentos.filter(
    (item) => item.ativo && publicados.some((modelo) => modelo.categoria === item.categoria),
  )
  const compativeis = publicados.filter((item) => item.categoria === categoria)
  const hoje = diaAgenda(new Date())

  function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const dados = new FormData(evento.currentTarget)
    try {
      const pedido = {
        equipamentoId,
        modeloId: String(dados.get('checklist') ?? ''),
        inspetor: String(dados.get('inspetor') ?? ''),
        operador: String(dados.get('operador') ?? ''),
        data: String(dados.get('data') ?? ''),
        hora: String(dados.get('hora') ?? ''),
        duracao: Number(dados.get('duracao')),
      }
      validarPedido?.(pedido)
      const item = salvarAgendamento(pedido, equipamentos, modelos, new Date(), edicao)
      aoSalvar(item)
    } catch (falha) {
      definirErro(falha instanceof Error ? falha.message : 'Não foi possível agendar a inspeção.')
    }
  }

  return (
    <form
      className="agenda-formulario"
      aria-label={edicao ? 'Editar inspeção agendada' : 'Nova inspeção agendada'}
      onSubmit={salvar}
    >
      <div className="agenda-form-cabecalho">
        <h3>{edicao ? 'Editar inspeção agendada' : 'Nova inspeção agendada'}</h3>
      </div>
      {edicao && (
        <p className="agenda-exemplo-identidade">
          <strong>Frota {edicao.frota}</strong>
          <span>
            Placa {edicao.placa || 'não informada'} · Operador {edicao.operador || 'não informado'}
          </span>
          <small>{edicao.equipamento}</small>
        </p>
      )}
      {!opcoes.length && (
        <p role="status">
          Agende com um equipamento ativo e um checklist publicado para a categoria.
        </p>
      )}
      <div className="agenda-form-grade">
        <label>
          Equipamento
          <select
            required
            value={equipamentoId}
            onChange={(e) => definirEquipamento(e.target.value)}
          >
            <option value="">Selecione o equipamento</option>
            {opcoes.map((item) => (
              <option key={item.id} value={item.id}>
                {item.frota} · {item.fabricante} {item.modelo}
              </option>
            ))}
          </select>
        </label>
        <label>
          Checklist
          <select
            key={equipamentoId}
            name="checklist"
            required
            disabled={!compativeis.length}
            defaultValue={
              edicao
                ? compativeis.find((item) => item.nome === edicao.checklist)?.id
                : compativeis.length === 1
                  ? compativeis[0].id
                  : ''
            }
          >
            <option value="">Selecione o checklist</option>
            {compativeis.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nome}
              </option>
            ))}
          </select>
        </label>
        <label>
          Inspetor
          <input
            name="inspetor"
            required
            maxLength={100}
            autoComplete="off"
            placeholder="Nome completo"
            defaultValue={edicao?.inspetor ?? inspetorInicial}
          />
        </label>
        <label>
          Operador
          <input
            name="operador"
            maxLength={100}
            autoComplete="off"
            placeholder="Nome do operador"
            defaultValue={edicao?.operador ?? ''}
          />
        </label>
        <label>
          Data
          <input
            name="data"
            type="date"
            min={hoje}
            defaultValue={
              edicao ? diaAgenda(new Date(edicao.programadaPara)) : dia >= hoje ? dia : hoje
            }
            required
          />
        </label>
        <label>
          Horário
          <input
            name="hora"
            type="time"
            required
            defaultValue={
              edicao
                ? new Intl.DateTimeFormat('en-GB', {
                    hour: '2-digit',
                    minute: '2-digit',
                    timeZone: 'America/Sao_Paulo',
                  }).format(new Date(edicao.programadaPara))
                : horarioInicial
            }
          />
        </label>
        <label>
          Duração em minutos
          <input
            name="duracao"
            type="number"
            min="5"
            max="480"
            defaultValue={edicao?.duracaoMinutos ?? duracaoInicial ?? 30}
            required
          />
        </label>
      </div>
      <CardResize>
        {erro && (
          <p className="agenda-erro t-erro-formulario" role="alert">
            {erro}
          </p>
        )}
      </CardResize>
      <div className="agenda-form-acoes">
        <button type="button" className="button secondary" onClick={aoCancelar}>
          Cancelar
        </button>
        <button type="submit" className="button primary" disabled={!opcoes.length}>
          {edicao ? 'Salvar alterações' : 'Salvar agendamento'}
        </button>
      </div>
    </form>
  )
}
