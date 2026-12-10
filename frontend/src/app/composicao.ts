import { criarConsultaInspecaoRascunho } from '../modules/checklists/execucao/application/consultar-rascunho'
import { repositorioInspecoesRascunhoHttp } from '../modules/checklists/execucao/infrastructure/api/repositorio-inspecoes-http'
import { criarGerenciadorPreferencias } from '../modules/configuracoes/preferencias/application/gerenciar'
import { repositorioPreferenciasLocal } from '../modules/configuracoes/preferencias/infrastructure/repositorio-local'
import { criarConsultaHistoricoFrota } from '../modules/equipamentos/historico/application/consultar'
import { criarFonteHistoricoFrota } from '../modules/equipamentos/historico/infrastructure/fonte-local'
import { inspecoesService } from '../services/inspecoes/inspecoes'
import { inspecoes as inspecoesDemonstracao } from '../data/inspecoes'
import { criarCadastroEquipamentos } from '../modules/equipamentos/cadastro/application/cadastro'
import { criarObservadorHistoricoEquipamentos } from '../modules/equipamentos/cadastro/infrastructure/observador-historico'
import { repositorioEquipamentosLocal } from '../modules/equipamentos/cadastro/infrastructure/repositorio-local'
import { criarConsultaConclusoes } from '../modules/indicadores/conclusoes/application/consultar'
import { criarPreferenciaPeriodoConclusoes } from '../modules/indicadores/conclusoes/application/periodo'
import { criarFonteAgendaConclusoes } from '../modules/indicadores/conclusoes/infrastructure/fonte-agenda'
import { repositorioPeriodoConclusoesSessao } from '../modules/indicadores/conclusoes/infrastructure/repositorio-sessao'
import { criarHistorico } from '../modules/indicadores/historico/application/consultar'
import { repositorioHistoricoLocal } from '../modules/indicadores/historico/infrastructure/repositorio-local'
import { criarConsultaPanorama } from '../modules/indicadores/panorama/application/consultar'
import { criarFonteAgendaLocal } from '../modules/indicadores/panorama/infrastructure/fonte-agenda-local'
import { criarAgendamento } from '../modules/inspecoes/agenda/application/agendar'
import { criarAlteracoesAgenda } from '../modules/inspecoes/agenda/application/alterar'
import { criarConsultaAgenda } from '../modules/inspecoes/agenda/application/consultar'
import { criarConsultaAtribuicoesHoje } from '../modules/inspecoes/agenda/application/consultar-atribuicoes'
import {
  repositorioAgendaExemplo,
  repositorioAlteracoesExemplo,
} from '../modules/inspecoes/agenda/infrastructure/repositorio-exemplo'
import { repositorioAgendaLocal } from '../modules/inspecoes/agenda/infrastructure/repositorio-local'
import { criarEstadoInspecaoCampo } from '../modules/inspecoes/campo/application/estado'
import { repositorioInspecaoCampoLocal } from '../modules/inspecoes/campo/infrastructure/repositorio-local'
import {
  consultarSessao,
  encerrarSessao,
  entrarSessao,
} from '../modules/acessos/sessao/application/gerenciarSessao'
import { repositorioSessaoSeed } from '../modules/acessos/sessao/infrastructure/repositorioSessaoSeed'
import { criarGerenciadorOrdens } from '../modules/manutencao/planejamento/application/gerenciar'
import { criarAgendaEquipe } from '../modules/manutencao/planejamento/application/agenda-equipe'
import { criarAgendamentoInspecaoEquipe } from '../modules/manutencao/planejamento/application/agendar-inspecao'
import { criarRegistroAlteracoesAgenda } from '../modules/inspecoes/agenda/application/registrar-alteracao'
import { repositorioOrdensLocal } from '../modules/manutencao/planejamento/infrastructure/repositorio-local'
import {
  falhasResolvidas,
  mantenedores,
  ordensExemplo,
} from '../modules/manutencao/planejamento/infrastructure/exemplos'
import { criarConsultaConfiabilidade } from '../modules/manutencao/planejamento/application/consultar-confiabilidade'
import { fonteConfiabilidadeExemplo } from '../modules/manutencao/planejamento/infrastructure/fonte-confiabilidade-exemplo'
export { carregarExemplosHistorico } from '../modules/indicadores/historico/infrastructure/dados-exemplo'
export { carregarInspecoesExemplo } from '../modules/indicadores/historico/infrastructure/inspecoes-exemplo'
export { preferenciaModoChecklist } from './composicao/checklists'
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
  (ordem) => {
    const responsavel = mantenedores
      .find((pessoa) => pessoa.id === ordem.mantenedorId)
      ?.nome.trim()
      .toLocaleLowerCase('pt-BR')
    const inicio = Date.parse(`${ordem.inicio}-03:00`)
    const fim = Date.parse(`${ordem.fim}-03:00`)
    const conflito = listarInspecoesDaEquipe().some((item) => {
      const horario = Date.parse(item.programadaPara)
      return (
        item.situacao === 'PENDENTE' &&
        item.inspetor.trim().toLocaleLowerCase('pt-BR') === responsavel &&
        inicio < horario + item.duracaoMinutos * 60_000 &&
        fim > horario
      )
    })
    if (conflito) throw new Error('Este mantenedor já possui uma inspeção nesse intervalo.')
  },
)
export const consultarConfiabilidade = criarConsultaConfiabilidade(fonteConfiabilidadeExemplo)
export const historicoOperacional = criarHistorico(repositorioHistoricoLocal)
export const cadastroEquipamentos = criarCadastroEquipamentos(
  repositorioEquipamentosLocal,
  criarObservadorHistoricoEquipamentos((observacoes) =>
    historicoOperacional.registrar(observacoes),
  ),
  () => crypto.randomUUID(),
  () => new Date(),
)
export const preferenciasConfiguracao = criarGerenciadorPreferencias(repositorioPreferenciasLocal)
export const periodoConclusoes = criarPreferenciaPeriodoConclusoes(
  repositorioPeriodoConclusoesSessao,
)
export const inspecaoCampo = criarEstadoInspecaoCampo(repositorioInspecaoCampoLocal)
export const consultarInspecaoRascunhoChecklist = criarConsultaInspecaoRascunho(
  repositorioInspecoesRascunhoHttp,
)
export const consultarAgenda = criarConsultaAgenda({
  listar: (agora) => [
    ...repositorioAgendaLocal.listar(agora),
    ...repositorioAgendaExemplo.listar(agora),
  ],
})
export const consultarHistoricoFrota = criarConsultaHistoricoFrota(
  criarFonteHistoricoFrota({
    equipamentos: () => cadastroEquipamentos.listar(),
    historico: () => historicoOperacional.listar(),
    agenda: () => repositorioAgendaLocal.listar(new Date()),
    inspecoes: () =>
      inspecoesService.listar().map((item) => ({
        ...item,
        exemplo: inspecoesDemonstracao.some((exemplo) => exemplo.id === item.id),
      })),
  }),
)
export const consultarAtribuicoesHoje = criarConsultaAtribuicoesHoje(repositorioAgendaLocal)
export const consultarConclusoes = criarConsultaConclusoes(
  criarFonteAgendaConclusoes([repositorioAgendaLocal, repositorioAgendaExemplo]),
)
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
export const consultarPanorama = criarConsultaPanorama(
  criarFonteAgendaLocal(() => repositorioAgendaLocal.listar(new Date())),
)
export const operacoesSessao = {
  consultar: () => consultarSessao(repositorioSessaoSeed),
  entrar: (email: string, senha: string) => entrarSessao(repositorioSessaoSeed, email, senha),
  sair: () => encerrarSessao(repositorioSessaoSeed),
}
