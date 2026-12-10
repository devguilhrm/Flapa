import { consolidarHome } from '../../modules/indicadores/visao-geral/application/consolidar'
import { criarFonteHomeLocal } from '../../modules/indicadores/visao-geral/infrastructure/fonte-local'
import { inspecaoCampo } from '../composicao'

const fonte = criarFonteHomeLocal(() => (inspecaoCampo.existe() ? inspecaoCampo.carregar() : null))
export const carregarHome = (agora = new Date()) => consolidarHome(fonte, agora)
