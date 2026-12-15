import { criarAdministracao } from '../../modules/acessos/administracao/application/administrar'
import { administracaoHttp } from '../../modules/acessos/administracao/infrastructure/administracao-http'
export const administracaoOperacional = criarAdministracao(administracaoHttp)
