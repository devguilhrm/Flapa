import { consultarRespostasRascunho } from '../../modules/checklists/execucao/infrastructure/rascunho-local'
import { consolidarHome } from '../../modules/indicadores/visao-geral/application/consolidar'
import type { FonteHome } from '../../modules/indicadores/visao-geral/domain/contratos'
import {
  inspecoes as exemplos,
  inspecoesDemonstrativas,
} from '../../modules/inspecoes/registros/infrastructure/exemplos'
import { definicaoInspecaoCampo, inspecaoCampo } from './campo'
import { cadastroEquipamentos } from './equipamentos'
import { inspecoesService } from './inspecoes'
import { checklistService } from './modelos-checklist'
import { ocorrenciasService } from './ocorrencias'
const fonte: FonteHome = {
  equipamentos: () => cadastroEquipamentos.listar(),
  modelos: () => checklistService.listarModelos(),
  demonstrativas: () => inspecoesDemonstrativas,
  idsExemplo: () => new Set(exemplos.map((item) => item.id)),
  inspecoes: () => inspecoesService.listar(),
  ocorrencias: () => ocorrenciasService.listar(),
  rascunhoInspecao: (id) => consultarRespostasRascunho(id),
  rascunhoChecklist: (modelo, equipamento) =>
    checklistService.existeRascunho(modelo, equipamento)
      ? checklistService.buscarRascunho(modelo, equipamento)
      : null,
  campo: () => inspecaoCampo.consultar(),
  definicaoCampo: () => definicaoInspecaoCampo,
}
export const carregarHome = (agora = new Date()) => consolidarHome(fonte, agora)
