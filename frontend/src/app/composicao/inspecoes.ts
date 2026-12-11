import { criarInspecoes } from '../../modules/inspecoes/registros/application/gerenciar'
import { inspecoes } from '../../modules/inspecoes/registros/infrastructure/exemplos'
import { criarRepositorioInspecoesExemplo } from '../../modules/inspecoes/registros/infrastructure/repositorio-exemplo'
export const inspecoesService = criarInspecoes(criarRepositorioInspecoesExemplo(inspecoes))
