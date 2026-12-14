import { modoDemonstracao } from '../../../../../app/composicao/sessao'
import { useEffect, useRef, useState } from 'react'
import { agendaEquipe, gerenciarOrdensManutencao } from '../../../../../app/composicao/agenda'
import type { Agendamento } from '../../../../inspecoes/api/domain'
import type { OrdemManutencao } from '../../domain/dados'
import type { AlvoAgenda, AvisoAgenda } from '../feedback'

type NovaOrdem = Pick<
  OrdemManutencao,
  'mantenedorId' | 'equipamento' | 'atividade' | 'inicio' | 'fim'
>

export function useOrdensManutencao() {
  const [ordens, definirOrdens] = useState<OrdemManutencao[]>([])
  const [inspecoes, definirInspecoes] = useState<Agendamento[]>([])
  const [erro, definirErro] = useState('')
  const [pronto, definirPronto] = useState(false)
  const [falhaLeitura, definirFalhaLeitura] = useState(false)
  const [avisoAgenda, definirAvisoAgenda] = useState<AvisoAgenda | null>(null)
  const sequencia = useRef(0)

  function confirmar(titulo: string, desfazer?: () => void, alvo?: AlvoAgenda) {
    definirAvisoAgenda({
      id: ++sequencia.current,
      titulo,
      detalhe: 'Salvo neste navegador.',
      desfazer,
      alvo,
    })
  }

  function desfazer() {
    if (!avisoAgenda?.desfazer) return false
    try {
      avisoAgenda.desfazer()
      atualizar()
      definirAvisoAgenda({
        id: ++sequencia.current,
        titulo: 'Alteração desfeita',
        detalhe: 'Situação anterior restaurada neste navegador.',
        alvo: avisoAgenda.alvo,
        desfeita: true,
      })
      return true
    } catch (falha) {
      definirErro(falha instanceof Error ? falha.message : 'Não foi possível desfazer a alteração.')
      return false
    }
  }

  function atualizar() {
    if (!modoDemonstracao()) return
    try {
      definirOrdens(gerenciarOrdensManutencao.listar())
      definirInspecoes(agendaEquipe.listar())
      definirErro('')
      definirFalhaLeitura(false)
    } catch (falha) {
      definirErro(falha instanceof Error ? falha.message : 'Não foi possível consultar as ordens.')
      definirFalhaLeitura(true)
    } finally {
      definirPronto(true)
    }
  }

  useEffect(() => {
    atualizar()
    window.addEventListener('focus', atualizar)
    window.addEventListener('storage', atualizar)
    return () => {
      window.removeEventListener('focus', atualizar)
      window.removeEventListener('storage', atualizar)
    }
  }, [])

  function mover(id: string, inicio: string, inspecao = false) {
    try {
      const alteracao = inspecao
        ? agendaEquipe.reprogramar(id, inicio)
        : gerenciarOrdensManutencao.reprogramar(id, inicio)
      atualizar()
      confirmar('Horário atualizado', alteracao?.desfazer, { id, inspecao })
      return true
    } catch (falha) {
      definirErro(falha instanceof Error ? falha.message : 'Não foi possível mover o agendamento.')
      return false
    }
  }

  function agendar(nova: NovaOrdem) {
    try {
      const alteracao = gerenciarOrdensManutencao.agendar(nova)
      atualizar()
      confirmar(
        'Ordem agendada',
        alteracao.desfazer,
        alteracao.registro ? { id: alteracao.registro.id, inspecao: false } : undefined,
      )
      return true
    } catch (falha) {
      definirErro(falha instanceof Error ? falha.message : 'Não foi possível agendar a ordem.')
      return false
    }
  }

  function remover(id: string, inspecao = false) {
    try {
      const alteracao = inspecao ? agendaEquipe.remover(id) : gerenciarOrdensManutencao.remover(id)
      atualizar()
      confirmar(inspecao ? 'Inspeção removida' : 'Ordem removida', alteracao?.desfazer, {
        id,
        inspecao,
      })
      return true
    } catch (falha) {
      definirErro(falha instanceof Error ? falha.message : 'Não foi possível remover a ordem.')
      return false
    }
  }

  return {
    ordens,
    inspecoes,
    mover,
    erro,
    pronto,
    falhaLeitura,
    atualizar,
    agendar,
    remover,
    limparErro: () => definirErro(''),
    feedback: {
      aviso: avisoAgenda,
      erro,
      confirmar,
      desfazer,
      dispensar: () => definirAvisoAgenda(null),
    },
  }
}
