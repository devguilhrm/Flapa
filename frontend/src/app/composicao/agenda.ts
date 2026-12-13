import { criarAgendamento } from '../../modules/inspecoes/agenda/application/agendar'
import { criarAgendaCentral } from '../../modules/inspecoes/agenda/application/agenda-central'
import { agendaHttp } from '../../modules/inspecoes/agenda/infrastructure/agenda-http'
import { criarAlteracoesAgenda } from '../../modules/inspecoes/agenda/application/alterar'
import { criarConsultaAgenda } from '../../modules/inspecoes/agenda/application/consultar'
import { criarConsultaAtribuicoesHoje } from '../../modules/inspecoes/agenda/application/consultar-atribuicoes'
import { criarRegistroAlteracoesAgenda } from '../../modules/inspecoes/agenda/application/registrar-alteracao'
import {
  repositorioAgendaExemplo,
  repositorioAlteracoesExemplo,
} from '../../modules/inspecoes/agenda/infrastructure/repositorio-exemplo'
import { repositorioAgendaLocal } from '../../modules/inspecoes/agenda/infrastructure/repositorio-local'
import { criarAgendaEquipe } from '../../modules/manutencao/planejamento/application/agenda-equipe'
import { criarAgendamentoInspecaoEquipe } from '../../modules/manutencao/planejamento/application/agendar-inspecao'
import { criarGerenciadorOrdens } from '../../modules/manutencao/planejamento/application/gerenciar'
import { criarValidacaoAgendaInspecoes } from '../../modules/manutencao/planejamento/application/validar-inspecoes'
import {
  falhasResolvidas,
  mantenedores,
  ordensExemplo,
} from '../../modules/manutencao/planejamento/infrastructure/exemplos'
import { repositorioOrdensLocal } from '../../modules/manutencao/planejamento/infrastructure/repositorio-local'
import { sessaoOperacional } from './sessao'

export const agendaCentral = criarAgendaCentral(agendaHttp, () => sessaoOperacional.atual())

export const mantenedoresManutencao = mantenedores
export const falhasResolvidasManutencao = falhasResolvidas
const listarInspecoesDaEquipe = () => {
  const agora = new Date()
  return [...repositorioAgendaLocal.listar(agora), ...repositorioAgendaExemplo.listar(agora)]
}
export const gerenciarOrdensManutencao = criarGerenciadorOrdens(
  repositorioOrdensLocal,
  mantenedores,
  ordensExemplo,
  () => crypto.randomUUID(),
  criarValidacaoAgendaInspecoes(mantenedores, listarInspecoesDaEquipe),
)
export const consultarAgenda = criarConsultaAgenda({
  listar: (agora) => [
    ...repositorioAgendaLocal.listar(agora),
    ...repositorioAgendaExemplo.listar(agora),
  ],
})
export const consultarAtribuicoesHoje = criarConsultaAtribuicoesHoje(repositorioAgendaLocal)
export const agendarInspecao = criarAgendamento(repositorioAgendaLocal, () => crypto.randomUUID())
const registrarAlteracaoAgenda = criarRegistroAlteracoesAgenda(
  repositorioAgendaLocal,
  repositorioAlteracoesExemplo,
)
const alteracoesAgenda = criarAlteracoesAgenda(repositorioAgendaLocal, repositorioAlteracoesExemplo)
export const removerAgendamento = alteracoesAgenda.remover
export const restaurarAgendamento = alteracoesAgenda.restaurar
export const restaurarEdicaoAgendamento = alteracoesAgenda.restaurarEdicao
export const obterAlteracaoExemplo = alteracoesAgenda.obterAlteracaoExemplo
export const salvarAlteracaoExemplo = alteracoesAgenda.salvarAlteracaoExemplo
export const agendaEquipe = criarAgendaEquipe(
  listarInspecoesDaEquipe,
  (item) => {
    if (item.exemplo) alteracoesAgenda.salvarAlteracaoExemplo(item.id, item)
    else alteracoesAgenda.restaurarEdicao(item)
  },
  (item) => {
    if (item.exemplo) alteracoesAgenda.salvarAlteracaoExemplo(item.id, null)
    else alteracoesAgenda.remover(item.id)
  },
  () =>
    gerenciarOrdensManutencao.listar().map((item) => ({
      inicio: item.inicio,
      fim: item.fim,
      responsavel: mantenedores.find((pessoa) => pessoa.id === item.mantenedorId)?.nome ?? '',
    })),
  registrarAlteracaoAgenda,
)
export const agendarInspecaoEquipe = criarAgendamentoInspecaoEquipe(
  agendarInspecao,
  registrarAlteracaoAgenda,
  agendaEquipe.validarHorario,
)
