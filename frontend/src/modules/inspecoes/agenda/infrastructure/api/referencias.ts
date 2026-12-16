import type { EquipamentoAgenda, ModeloAgenda, ResponsavelAgenda } from '../../domain/dados'

export type EquipamentoAgendaDto = {
  id: string
  fleetNumber: string
  categoryId: string
  manufacturerId: string
  modelId: string
  categoryName: string
  manufacturerName: string
  modelName: string
  workFrontName: string
  active: boolean
  qrToken?: string | null
  licensePlate: string | null
}

export type ResponsavelAgendaDto = { id: string; name: string }

export type ChecklistAgendaDto = { id: string; name: string; number: number }

export function converterEquipamentoAgenda(item: EquipamentoAgendaDto): EquipamentoAgenda {
  return {
    id: item.id,
    frota: item.fleetNumber,
    categoriaId: item.categoryId,
    fabricanteId: item.manufacturerId,
    modeloId: item.modelId,
    categoria: item.categoryName,
    fabricante: item.manufacturerName,
    modelo: item.modelName,
    frenteAtual: item.workFrontName,
    ativo: item.active,
    placa: item.licensePlate,
    qrToken: item.qrToken,
  }
}

export function converterResponsavelAgenda(item: ResponsavelAgendaDto): ResponsavelAgenda {
  return { id: item.id, nome: item.name }
}

export function converterChecklistAgenda(
  item: ChecklistAgendaDto,
  categoria: string,
): ModeloAgenda {
  return {
    id: item.id,
    nome: `${item.name} · v${item.number}`,
    categoria,
    status: 'PUBLICADO',
  }
}
