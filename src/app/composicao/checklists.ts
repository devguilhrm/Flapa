import { criarPreferenciaModoChecklist } from '../../modules/checklists/execucao/application/modo'
import { repositorioModoChecklistLocal } from '../../modules/checklists/execucao/infrastructure/repositorio-modo-local'

export const preferenciaModoChecklist = criarPreferenciaModoChecklist(repositorioModoChecklistLocal)
