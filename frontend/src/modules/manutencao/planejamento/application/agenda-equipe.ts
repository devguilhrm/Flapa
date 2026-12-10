import type { Agendamento } from '../../../inspecoes/agenda/domain/dados'
import type { RegistrarAlteracaoAgenda } from '../../../inspecoes/agenda/domain/contratos'

export function criarAgendaEquipe(
  listar: () => Agendamento[],
  salvar: (item: Agendamento) => void,
  excluir?: (item: Agendamento) => void,
  listarOrdens: () => { responsavel: string; inicio: string; fim: string }[] = () => [],
  registrarAlteracao?: RegistrarAlteracaoAgenda,
) {
  function validarHorario(
    inspetor: string,
    inicio: string,
    duracao: number,
    id?: string,
    equipamentoId?: string,
  ) {
    const de = Date.parse(inicio)
    const ate = de + duracao * 60_000
    const nome = inspetor.trim().toLocaleLowerCase('pt-BR')
    const conflitoInspecao = listar().some((item) => {
      const horario = Date.parse(item.programadaPara)
      return (
        item.id !== id &&
        item.situacao === 'PENDENTE' &&
        (item.inspetor.trim().toLocaleLowerCase('pt-BR') === nome ||
          (equipamentoId && item.equipamentoId === equipamentoId)) &&
        de < horario + item.duracaoMinutos * 60_000 &&
        ate > horario
      )
    })
    const conflitoOrdem = listarOrdens().some(
      (item) =>
        item.responsavel.trim().toLocaleLowerCase('pt-BR') === nome &&
        de < Date.parse(`${item.fim}-03:00`) &&
        ate > Date.parse(`${item.inicio}-03:00`),
    )
    if (conflitoInspecao || conflitoOrdem)
      throw new Error('O responsável ou o equipamento já tem um compromisso nesse horário.')
  }

  function pendente(id: string) {
    const item = listar().find((registro) => registro.id === id)
    if (!item) throw new Error('Inspeção agendada não encontrada.')
    if (item.situacao !== 'PENDENTE')
      throw new Error('Apenas inspeções pendentes podem ser movidas ou alteradas.')
    return item
  }
  function alterar(anterior: Agendamento, executar: () => Agendamento | null) {
    const validar = (item: Agendamento) =>
      validarHorario(
        item.inspetor,
        item.programadaPara,
        item.duracaoMinutos,
        item.id,
        item.equipamentoId,
      )
    if (registrarAlteracao) return registrarAlteracao(anterior, executar, validar)
    executar()
  }

  return {
    listar: () => listar().filter((item) => item.situacao !== 'CANCELADA'),
    validarHorario,
    editarExemplo(item: Agendamento) {
      const anterior = pendente(item.id)
      if (item.situacao !== 'CANCELADA')
        validarHorario(
          item.inspetor,
          item.programadaPara,
          item.duracaoMinutos,
          item.id,
          item.equipamentoId,
        )
      return alterar(anterior, () => {
        salvar(item)
        return item
      })
    },
    remover(id: string) {
      const item = pendente(id)
      if (!excluir) throw new Error('Remoção indisponível.')
      const executarExclusao = excluir
      return alterar(item, () => {
        executarExclusao(item)
        return null
      })
    },
    reprogramar(id: string, inicio: string) {
      const item = pendente(id)
      if (
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(inicio) ||
        !Number.isFinite(Date.parse(`${inicio}-03:00`))
      )
        throw new Error('Informe um horário válido.')
      validarHorario(
        item.inspetor,
        `${inicio}:00-03:00`,
        item.duracaoMinutos,
        id,
        item.equipamentoId,
      )
      return alterar(item, () => {
        const registro = { ...item, programadaPara: `${inicio}:00-03:00` }
        salvar(registro)
        return registro
      })
    },
  }
}
