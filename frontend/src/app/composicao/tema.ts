import { criarPreferenciaTema } from '../../modules/configuracoes/preferencias/application/tema'
import {
  repositorioTemaLocal,
  chaveTema,
} from '../../modules/configuracoes/preferencias/infrastructure/tema-local'
export { chaveTema }
export const preferenciaTema = criarPreferenciaTema(repositorioTemaLocal)
