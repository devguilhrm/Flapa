import { inspecoesDemonstrativas, inspecoes as inspecoesIniciais } from '../../../../data/inspecoes'
import { inspecoesService } from '../../../../services/inspecoes/inspecoes'
import { servicoEquipamentos } from '../../../../services/equipamentos/cadastro'
import { checklistService } from '../../../../services/checklists/modelos'
import { ocorrenciasService } from '../../../../services/inspecoes/ocorrencias'
import type { FonteHome } from '../domain/contratos'

// O chamador injeta a consulta de campo; o adaptador não importa a composição.
export function criarFonteHomeLocal(campo: FonteHome['campo']): FonteHome {
  return {
    equipamentos: () => servicoEquipamentos.listar(),
    modelos: () => checklistService.listarModelos(),
    demonstrativas: () => inspecoesDemonstrativas,
    idsExemplo: () => new Set(inspecoesIniciais.map((item) => item.id)),
    inspecoes: () => inspecoesService.listar(),
    ocorrencias: () => ocorrenciasService.listar(),
    rascunhoInspecao(id) {
      const salvo = localStorage.getItem(`flapa-checklist-inspecao-${id}`)
      return salvo ? JSON.parse(salvo).respostas : null
    },
    rascunhoChecklist(modelo, equipamento) {
      if (!localStorage.getItem(checklistService.criarChaveRascunho(modelo, equipamento)))
        return null
      return checklistService.buscarRascunho(modelo, equipamento)
    },
    campo,
  }
}
