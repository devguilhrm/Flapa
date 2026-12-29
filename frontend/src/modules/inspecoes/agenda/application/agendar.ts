import {
  diaAgenda,
  type Agendamento,
  type EquipamentoAgenda,
  type ModeloAgenda,
  type RepositorioAgendaLocal,
} from '../domain/dados'

export type PedidoAgenda = {
  equipamentoId: string
  modeloId: string
  inspetor: string
  operador?: string
  data: string
  hora: string
  duracao: number
}

export function criarAgendamento(repositorio: RepositorioAgendaLocal, gerarId: () => string) {
  return (
    pedido: PedidoAgenda,
    equipamentos: EquipamentoAgenda[],
    modelos: ModeloAgenda[],
    agora = new Date(),
    edicao?: Agendamento,
  ) => {
    const equipamento = equipamentos.find((item) => item.id === pedido.equipamentoId && item.ativo)
    if (!equipamento) throw new Error('Selecione um equipamento ativo.')
    const modelo = modelos.find(
      (item) =>
        item.id === pedido.modeloId &&
        item.status === 'PUBLICADO' &&
        item.categoria === equipamento.categoria,
    )
    if (!modelo)
      throw new Error('Selecione um checklist publicado para a categoria do equipamento.')
    const inspetor = pedido.inspetor.trim()
    if (!inspetor) throw new Error('Informe o nome do inspetor.')
    const programadaPara = `${pedido.data}T${pedido.hora}:00-03:00`
    const inicio = Date.parse(programadaPara)
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(pedido.data) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(pedido.hora) ||
      !Number.isFinite(inicio) ||
      diaAgenda(new Date(inicio)) !== pedido.data
    ) {
      throw new Error('Informe uma data e um horário válidos.')
    }
    if (inicio <= agora.getTime()) throw new Error('Escolha um horário futuro.')
    if (!Number.isInteger(pedido.duracao) || pedido.duracao < 5 || pedido.duracao > 480)
      throw new Error('Informe uma duração de 5 a 480 minutos.')
    const fim = inicio + pedido.duracao * 60000
    const conflita = repositorio.listar(agora).some((item) => {
      const outroInicio = Date.parse(item.programadaPara)
      const mesmoInspetor =
        item.inspetor.toLocaleLowerCase('pt-BR') === inspetor.toLocaleLowerCase('pt-BR')
      return (
        item.id !== edicao?.id &&
        item.situacao === 'PENDENTE' &&
        (item.equipamentoId === equipamento.id || mesmoInspetor) &&
        inicio < outroInicio + item.duracaoMinutos * 60000 &&
        outroInicio < fim
      )
    })
    if (conflita)
      throw new Error('Já existe um agendamento neste horário para o equipamento ou inspetor.')
    const item: Agendamento = {
      id: edicao?.id ?? gerarId(),
      equipamentoId: equipamento.id,
      frota: equipamento.frota,
      categoria: equipamento.categoria,
      equipamento: `${equipamento.fabricante} ${equipamento.modelo}`,
      frente: equipamento.frenteAtual || 'Sem frente',
      inspetor,
      operador: pedido.operador?.trim() || null,
      placa: equipamento.placa ?? null,
      checklist: modelo.nome,
      duracaoMinutos: pedido.duracao,
      programadaPara,
      situacao: 'PENDENTE',
    }
    try {
      if (edicao) repositorio.substituir(item)
      else repositorio.adicionar(item)
    } catch {
      throw new Error('Não foi possível salvar o agendamento neste dispositivo.')
    }
    return item
  }
}
