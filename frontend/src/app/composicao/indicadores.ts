import { criarConsultaHistoricoFrota } from '../../modules/equipamentos/historico/application/consultar'
import { criarFonteHistoricoFrota } from '../../modules/equipamentos/historico/infrastructure/fonte-local'
import { criarConsultaConclusoes } from '../../modules/indicadores/conclusoes/application/consultar'
import { criarPreferenciaPeriodoConclusoes } from '../../modules/indicadores/conclusoes/application/periodo'
import { criarFonteAgendaConclusoes } from '../../modules/indicadores/conclusoes/infrastructure/fonte-agenda'
import { repositorioPeriodoConclusoesSessao } from '../../modules/indicadores/conclusoes/infrastructure/repositorio-sessao'
import { criarConsultaPanorama } from '../../modules/indicadores/panorama/application/consultar'
import { criarFonteAgendaLocal } from '../../modules/indicadores/panorama/infrastructure/fonte-agenda-local'
import { repositorioAgendaExemplo } from '../../modules/inspecoes/agenda/infrastructure/repositorio-exemplo'
import { repositorioAgendaLocal } from '../../modules/inspecoes/agenda/infrastructure/repositorio-local'
import { inspecoes as inspecoesDemonstracao } from '../../modules/inspecoes/registros/infrastructure/exemplos'
import { criarConsultaConfiabilidade } from '../../modules/manutencao/planejamento/application/consultar-confiabilidade'
import { fonteConfiabilidadeExemplo } from '../../modules/manutencao/planejamento/infrastructure/fonte-confiabilidade-exemplo'
import { cadastroEquipamentos } from './equipamentos'
import { historicoOperacional } from './historico'
import { inspecoesService } from './inspecoes'
export const consultarConfiabilidade = criarConsultaConfiabilidade(fonteConfiabilidadeExemplo)
export const periodoConclusoes = criarPreferenciaPeriodoConclusoes(
  repositorioPeriodoConclusoesSessao,
)
export const consultarConclusoes = criarConsultaConclusoes(
  criarFonteAgendaConclusoes([repositorioAgendaLocal, repositorioAgendaExemplo]),
)
export const consultarPanorama = criarConsultaPanorama(
  criarFonteAgendaLocal(() => repositorioAgendaLocal.listar(new Date())),
)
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
