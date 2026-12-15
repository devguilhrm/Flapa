import type { Equipamento } from './dados'

export interface RepositorioEquipamentos {
  listar(): Equipamento[]
  salvar(equipamentos: Equipamento[]): void
}

export type RegistrarHistoricoEquipamentos = (
  equipamentos: Equipamento[],
  excluido?: Equipamento,
) => void
