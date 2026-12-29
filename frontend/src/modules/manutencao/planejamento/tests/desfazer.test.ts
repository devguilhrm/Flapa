import { describe, expect, it } from 'vitest'
import { criarAgendamento } from '../../../inspecoes/agenda/application/agendar'
import { criarRegistroAlteracoesAgenda } from '../../../inspecoes/agenda/application/registrar-alteracao'
import type { Agendamento } from '../../../inspecoes/agenda/domain/dados'
import { criarAgendaEquipe } from '../application/agenda-equipe'
import { criarAgendamentoInspecaoEquipe } from '../application/agendar-inspecao'
import { criarGerenciadorOrdens } from '../application/gerenciar'
import type { OrdemManutencao } from '../domain/dados'

const ordem: OrdemManutencao = {
  id: 'ex-1',
  mantenedorId: 'ana',
  equipamento: 'EQ-1',
  atividade: 'Revisão',
  inicio: '2099-12-03T08:00',
  fim: '2099-12-03T10:00',
  origem: 'exemplo',
}
const inspecao: Agendamento = {
  id: 'i-1',
  frota: 'EQ-1',
  equipamento: 'Teste',
  categoria: 'Teste',
  inspetor: 'Ana',
  frente: 'Norte',
  checklist: 'Inspeção',
  duracaoMinutos: 30,
  programadaPara: '2099-12-03T08:00:00-03:00',
  situacao: 'PENDENTE',
}

function montarOrdens() {
  let locais: OrdemManutencao[] = []
  let sequencia = 0
  let falhar = false
  const gerenciar = criarGerenciadorOrdens(
    {
      listar: () => locais,
      salvar: (valor) => {
        if (falhar) throw new Error('Armazenamento indisponível')
        locais = valor
      },
    },
    [{ id: 'ana', nome: 'Ana', especialidade: 'Elétrica' }],
    () => [ordem],
    () => `local-${++sequencia}`,
  )
  return {
    gerenciar,
    locais: () => locais,
    falhar: () => {
      falhar = true
    },
  }
}

function montarInspecoes(exemplo = false) {
  let locais: Agendamento[] = exemplo ? [] : [inspecao]
  let alteracao: Agendamento | null | undefined
  const base = { ...inspecao, exemplo: true }
  const local = {
    listar: () => locais,
    adicionar: (item: Agendamento) => {
      locais = [...locais, item]
    },
    substituir: (item: Agendamento) => {
      locais = locais.map((atual) => (atual.id === item.id ? item : atual))
    },
    remover: (id: string) => {
      locais = locais.filter((item) => item.id !== id)
    },
  }
  const registrar = criarRegistroAlteracoesAgenda(local, {
    obter: () => alteracao,
    definir: (_id, item) => {
      alteracao = item
    },
  })
  const listar = () => (exemplo ? (alteracao === null ? [] : [alteracao ?? base]) : locais)
  const salvar = (item: Agendamento) => {
    if (exemplo) alteracao = item
    else local.substituir(item)
  }
  const agenda = criarAgendaEquipe(
    listar,
    salvar,
    (item) => {
      if (exemplo) alteracao = null
      else local.remover(item.id)
    },
    () => [],
    registrar,
  )
  return { agenda, registrar, local, listar, alteracao: () => alteracao }
}

describe('desfazer operações da agenda', () => {
  it('reverte criação e movimento sem apagar outra ordem e recupera a origem do exemplo', () => {
    const { gerenciar, locais } = montarOrdens()
    const movida = gerenciar.reprogramar(ordem.id, '2099-12-04T11:00')
    gerenciar.agendar({ ...ordem, inicio: '2099-12-05T14:00', fim: '2099-12-05T15:00' })
    movida.desfazer()
    expect(gerenciar.listar().find((item) => item.id === ordem.id)).toEqual(ordem)
    expect(locais()).toHaveLength(1)
    const criada = gerenciar.agendar({
      ...ordem,
      inicio: '2099-12-06T14:00',
      fim: '2099-12-06T15:00',
    })
    criada.desfazer()
    expect(locais()).toHaveLength(1)
  })

  it('restaura uma ordem removida e rejeita reversão quando o horário ficou ocupado', () => {
    const { gerenciar } = montarOrdens()
    const criada = gerenciar.agendar({
      ...ordem,
      inicio: '2099-12-04T14:00',
      fim: '2099-12-04T15:00',
    }).registro
    if (!criada) throw new Error('Ordem ausente')
    const removida = gerenciar.remover(criada.id)
    removida.desfazer()
    expect(gerenciar.listar().find((item) => item.id === criada.id)).toEqual(criada)
    const removidaNovamente = gerenciar.remover(criada.id)
    gerenciar.agendar({ ...ordem, inicio: '2099-12-04T14:00', fim: '2099-12-04T15:00' })
    expect(() => removidaNovamente.desfazer()).toThrow(/ocupado/)
    expect(gerenciar.listar().some((item) => item.id === criada.id)).toBe(false)
  })

  it('não desfaz uma ordem alterada posteriormente e não oculta falha de armazenamento', () => {
    const { gerenciar, falhar } = montarOrdens()
    const primeira = gerenciar.reprogramar(ordem.id, '2099-12-04T11:00')
    const segunda = gerenciar.reprogramar(ordem.id, '2099-12-05T11:00')
    expect(() => primeira.desfazer()).toThrow(/mudou depois/)
    falhar()
    expect(() => segunda.desfazer()).toThrow(/Armazenamento indisponível/)
    expect(gerenciar.listar().find((item) => item.id === ordem.id)?.inicio).toBe('2099-12-05T11:00')
  })

  it('restaura inspeção local removida e impede a mesma reversão duas vezes', () => {
    const { agenda, listar } = montarInspecoes()
    const removida = agenda.remover(inspecao.id)
    expect(listar()).toHaveLength(0)
    removida?.desfazer()
    expect(listar()).toEqual([inspecao])
    expect(() => removida?.desfazer()).toThrow(/já foi desfeita/)
  })

  it('recupera ausência de alteração no exemplo e preserva uma alteração anterior existente', () => {
    const { agenda, alteracao } = montarInspecoes(true)
    const movida = agenda.reprogramar(inspecao.id, '2099-12-04T10:00')
    movida?.desfazer()
    expect(alteracao()).toBeUndefined()
    agenda.reprogramar(inspecao.id, '2099-12-04T10:00')
    const anterior = alteracao()
    const removida = agenda.remover(inspecao.id)
    removida?.desfazer()
    expect(alteracao()).toEqual(anterior)
  })

  it('não sobrescreve uma inspeção atualizada e verifica conflito ao restaurar', () => {
    const { agenda, local } = montarInspecoes()
    const movida = agenda.reprogramar(inspecao.id, '2099-12-04T10:00')
    local.substituir({ ...inspecao, situacao: 'ATENDIDA' })
    expect(() => movida?.desfazer()).toThrow(/mudou depois/)
    local.substituir(inspecao)
    const removida = agenda.remover(inspecao.id)
    local.adicionar({ ...inspecao, id: 'outra' })
    expect(() => removida?.desfazer()).toThrow(/compromisso/)
  })

  it('desfaz criação e edição de inspeção pelo mesmo caso de uso utilizado no editor', () => {
    const { agenda, registrar, local, listar } = montarInspecoes()
    const agendar = criarAgendamentoInspecaoEquipe(
      criarAgendamento(local, () => 'nova-inspecao'),
      registrar,
      agenda.validarHorario,
    )
    const equipamentos = [
      {
        id: 'eq',
        frota: 'EQ-2',
        fabricante: 'Teste',
        modelo: 'Modelo',
        categoria: 'Teste',
        ativo: true,
      },
    ]
    const modelos = [{ id: 'm', nome: 'Inspeção', categoria: 'Teste', status: 'PUBLICADO' }]
    const pedido = {
      equipamentoId: 'eq',
      modeloId: 'm',
      inspetor: 'Bia',
      data: '2099-12-04',
      hora: '10:00',
      duracao: 30,
    }
    const criada = agendar(pedido, equipamentos, modelos)
    expect(listar()).toHaveLength(2)
    const editada = agendar(
      { ...pedido, hora: '11:00' },
      equipamentos,
      modelos,
      new Date(),
      criada.registro,
    )
    editada.desfazer()
    expect(listar().find((item) => item.id === 'nova-inspecao')?.programadaPara).toBe(
      '2099-12-04T10:00:00-03:00',
    )
    criada.desfazer()
    expect(listar()).toEqual([inspecao])
  })
})
