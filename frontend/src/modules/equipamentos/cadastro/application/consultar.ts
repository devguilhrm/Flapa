import type { Equipamento } from '../domain/dados'
import { filtrarEquipamentos, type FiltrosEquipamentos } from '../domain/filtros'
import { buscarEquipamentos } from '../domain/regras'

export function consultarEquipamentos(
  equipamentos: Equipamento[],
  busca: string,
  filtros: FiltrosEquipamentos,
) {
  return filtrarEquipamentos(buscarEquipamentos(equipamentos, busca), filtros)
}
