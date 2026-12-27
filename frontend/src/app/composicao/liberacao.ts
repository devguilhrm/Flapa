import { criarLiberacao } from '../../modules/equipamentos/liberacao/application/decidir'
import {
  transporteUso,
  pendenciasUso,
} from '../../modules/equipamentos/liberacao/infrastructure/repositorios'
import { sessaoOperacional } from './sessao'
export const liberacaoEquipamento = criarLiberacao(
  transporteUso,
  pendenciasUso,
  () => sessaoOperacional.atual(),
  () => crypto.randomUUID(),
)
